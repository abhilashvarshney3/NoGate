import { describe, expect, it } from 'vitest';
import { computeHabitStats, getNextStatus } from './streakEngine';
import { makeLogId, type Habit, type HabitLog } from './types';

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h1',
    name: 'Test Habit',
    emoji: '🎯',
    color: 'emerald',
    category: 'Health',
    schedule: { type: 'daily' },
    order: 0,
    archived: false,
    createdAt: '2025-01-01T12:00:00.000Z',
    updatedAt: '2025-01-01T12:00:00.000Z',
    ...overrides,
  };
}

function makeLog(
  habitId: string,
  date: string,
  status: 'done' | 'rest'
): HabitLog {
  return {
    id: makeLogId(habitId, date),
    habitId,
    date,
    status,
    updatedAt: `${date}T12:00:00.000Z`,
  };
}

describe('streakEngine', () => {
  it('preserves yesterday’s active streak when today is not yet checked', () => {
    const habit = makeHabit();
    const today = '2025-05-10';
    const logs = [
      makeLog('h1', '2025-05-07', 'done'),
      makeLog('h1', '2025-05-08', 'done'),
      makeLog('h1', '2025-05-09', 'done'),
      // 2025-05-10 (today) intentionally unchecked
    ];

    const stats = computeHabitStats(habit, logs, today);
    expect(stats.currentStreak).toBe(3);
    expect(stats.bestStreak).toBe(3);
    expect(stats.totalCompletions).toBe(3);
    expect(stats.streakUnit).toBe('days');
  });

  it('increments current streak once today is checked done', () => {
    const habit = makeHabit();
    const today = '2025-05-10';
    const logs = [
      makeLog('h1', '2025-05-07', 'done'),
      makeLog('h1', '2025-05-08', 'done'),
      makeLog('h1', '2025-05-09', 'done'),
      makeLog('h1', '2025-05-10', 'done'),
    ];

    const stats = computeHabitStats(habit, logs, today);
    expect(stats.currentStreak).toBe(4);
    expect(stats.bestStreak).toBe(4);
    expect(stats.totalCompletions).toBe(4);
  });

  it('preserves streak across Rest/Skipped days without inflating count', () => {
    const habit = makeHabit();
    const today = '2025-05-10';
    const logs = [
      makeLog('h1', '2025-05-05', 'done'),
      makeLog('h1', '2025-05-06', 'done'),
      makeLog('h1', '2025-05-07', 'rest'), // guilt-free rest day
      makeLog('h1', '2025-05-08', 'done'),
      makeLog('h1', '2025-05-09', 'done'),
    ];

    const stats = computeHabitStats(habit, logs, today);
    expect(stats.currentStreak).toBe(4);
    expect(stats.bestStreak).toBe(4);
    expect(stats.totalCompletions).toBe(4);
    expect(stats.consistency30d).toBe(100);
  });

  it('ignores unscheduled days cleanly for specific_days schedules', () => {
    // Mon (1), Wed (3), Fri (5)
    const habit = makeHabit({
      schedule: { type: 'specific_days', days: [1, 3, 5] },
    });
    // 2025-05-10 is Saturday
    const logs = [
      makeLog('h1', '2025-05-05', 'done'), // Mon
      makeLog('h1', '2025-05-07', 'done'), // Wed
      makeLog('h1', '2025-05-09', 'done'), // Fri
    ];

    const stats = computeHabitStats(habit, logs, '2025-05-10');
    expect(stats.currentStreak).toBe(3);
    expect(stats.bestStreak).toBe(3);
    expect(stats.consistency30d).toBe(100);
  });

  it('breaks current streak on a missed scheduled past day and preserves best streak across gaps', () => {
    const habit = makeHabit();
    const logs = [
      // Earlier 5-day run
      makeLog('h1', '2025-05-01', 'done'),
      makeLog('h1', '2025-05-02', 'done'),
      makeLog('h1', '2025-05-03', 'done'),
      makeLog('h1', '2025-05-04', 'done'),
      makeLog('h1', '2025-05-05', 'done'),
      // 2025-05-06 missed!
      // Current 2-day run
      makeLog('h1', '2025-05-07', 'done'),
      makeLog('h1', '2025-05-08', 'done'),
    ];

    const stats = computeHabitStats(habit, logs, '2025-05-09');
    expect(stats.currentStreak).toBe(2);
    expect(stats.bestStreak).toBe(5);
    expect(stats.totalCompletions).toBe(7);
  });

  it('calculates flexible X times / week streaks without breaking on incomplete current week', () => {
    const habit = makeHabit({
      schedule: { type: 'weekly_target', target: 3 },
    });

    const logs = [
      // Week 1 (2025-04-21..27): 3 done -> completed
      makeLog('h1', '2025-04-21', 'done'),
      makeLog('h1', '2025-04-23', 'done'),
      makeLog('h1', '2025-04-25', 'done'),
      // Week 2 (2025-04-28..05-04): 3 done -> completed
      makeLog('h1', '2025-04-28', 'done'),
      makeLog('h1', '2025-04-30', 'done'),
      makeLog('h1', '2025-05-02', 'done'),
      // Current week (2025-05-05..11): only 1 done so far on Wed 2025-05-07
      makeLog('h1', '2025-05-05', 'done'),
    ];

    const stats = computeHabitStats(habit, logs, '2025-05-07');
    expect(stats.streakUnit).toBe('weeks');
    expect(stats.currentStreak).toBe(2);
    expect(stats.bestStreak).toBe(2);
    expect(stats.currentWeekDone).toBe(1);
    expect(stats.currentWeekTarget).toBe(3);
    expect(stats.totalCompletions).toBe(7);
  });

  it('increments weekly streak when current week reaches target', () => {
    const habit = makeHabit({
      schedule: { type: 'weekly_target', target: 2 },
    });

    const logs = [
      // Previous week (2025-04-28..05-04): 2 done
      makeLog('h1', '2025-04-29', 'done'),
      makeLog('h1', '2025-05-02', 'done'),
      // Current week (2025-05-05..11): 2 done
      makeLog('h1', '2025-05-05', 'done'),
      makeLog('h1', '2025-05-07', 'done'),
    ];

    const stats = computeHabitStats(habit, logs, '2025-05-07');
    expect(stats.currentStreak).toBe(2);
    expect(stats.bestStreak).toBe(2);
    expect(stats.currentWeekDone).toBe(2);
  });

  it('does not inflate 30d consistency to 100% on unscheduled bonus days or backdated sparse logs', () => {
    // Specific days: Mon (1), Tue (2), Thu (4), Fri (5); created on Sunday 2026-12-27
    const specificHabit = makeHabit({
      schedule: { type: 'specific_days', days: [1, 2, 4, 5] },
      createdAt: '2026-12-27T12:00:00.000Z',
    });

    // Only completed on unscheduled Sunday bonus day
    const bonusOnlyStats = computeHabitStats(
      specificHabit,
      [makeLog('h1', '2026-12-27', 'done')],
      '2026-12-27'
    );
    expect(bonusOnlyStats.totalCompletions).toBe(1);
    expect(bonusOnlyStats.consistency30d).toBe(0);

    // Backdated single completion to Thu 2026-12-10 before createdAt with all subsequent scheduled days missed
    // Scheduled days from Dec 10..Dec 25: Dec 10, 11, 14, 15, 17, 18, 21, 22, 24, 25 (10 days)
    const backdatedStats = computeHabitStats(
      specificHabit,
      [makeLog('h1', '2026-12-10', 'done')],
      '2026-12-27'
    );
    expect(backdatedStats.totalCompletions).toBe(1);
    expect(backdatedStats.consistency30d).toBe(10);

    // Weekly target 4x/week with only 1 completion on day 1 should be 25%, not 100%
    const weeklyHabit = makeHabit({
      schedule: { type: 'weekly_target', target: 4 },
      createdAt: '2026-12-27T12:00:00.000Z',
    });
    const weeklyDayOneStats = computeHabitStats(
      weeklyHabit,
      [makeLog('h1', '2026-12-27', 'done')],
      '2026-12-27'
    );
    expect(weeklyDayOneStats.consistency30d).toBe(25);
  });

  it('cycles status cleanly: empty -> done -> rest -> empty', () => {
    expect(getNextStatus(undefined)).toBe('done');
    expect(getNextStatus('done')).toBe('rest');
    expect(getNextStatus('rest')).toBeNull();
  });
});
