import {
  addDays,
  diffDays,
  getDateRange,
  getDayOfWeek,
  getWeekStartMonday,
} from '../../core/date';
import type { Habit, HabitLog, HabitStats } from './types';

/**
 * Returns true if the habit is scheduled on a given local YYYY-MM-DD date.
 * Flexible weekly_target habits are always eligible on any day of the week.
 */
export function isScheduledOnDate(habit: Habit, dateStr: string): boolean {
  const { schedule } = habit;
  if (schedule.type === 'daily') return true;
  if (schedule.type === 'weekly_target') return true;
  return schedule.days.includes(getDayOfWeek(dateStr));
}

/**
 * Builds a fast date -> HabitLog lookup map for a single habit.
 */
export function buildLogMap(habitId: string, logs: HabitLog[]): Map<string, HabitLog> {
  const map = new Map<string, HabitLog>();
  for (const log of logs) {
    if (log.habitId === habitId) {
      map.set(log.date, log);
    }
  }
  return map;
}

/**
 * Pure deterministic calculation for guilt-free streaks & stats.
 *
 * Rules:
 * - "done" increments the active streak.
 * - "rest" (skipped) and unscheduled days DO NOT break the streak and DO NOT inflate count.
 * - If today is not yet marked done, yesterday's active streak is preserved.
 * - For weekly_target habits, consecutive completed weeks increment the streak;
 *   an incomplete current week does not break the streak early.
 */
export function computeHabitStats(
  habit: Habit,
  logs: HabitLog[],
  todayStr: string
): HabitStats {
  const logMap = buildLogMap(habit.id, logs);

  let totalCompletions = 0;
  let earliestLogDate: string | null = null;

  for (const [date, log] of logMap.entries()) {
    if (date > todayStr) continue;
    if (log.status === 'done') {
      totalCompletions++;
    }
    if (earliestLogDate === null || date < earliestLogDate) {
      earliestLogDate = date;
    }
  }

  if (habit.schedule.type === 'weekly_target') {
    return computeWeeklyTargetStats(
      habit,
      logMap,
      todayStr,
      totalCompletions,
      earliestLogDate
    );
  }

  if (earliestLogDate === null) {
    return {
      currentStreak: 0,
      bestStreak: 0,
      consistency30d: 0,
      totalCompletions: 0,
      streakUnit: 'days',
    };
  }

  // 1. Current streak (walk backwards from todayStr)
  let currentStreak = 0;
  let cursor = todayStr;
  while (cursor >= earliestLogDate) {
    const log = logMap.get(cursor);
    const status = log?.status;
    const isToday = cursor === todayStr;

    if (status === 'done') {
      currentStreak++;
    } else if (status === 'rest') {
      // Guilt-free rest day preserves streak without incrementing
    } else if (!isScheduledOnDate(habit, cursor)) {
      // Unscheduled day preserves streak without incrementing
    } else if (isToday) {
      // Today not checked yet — do NOT break active streak from yesterday
    } else {
      // Missed scheduled past day breaks current streak
      break;
    }

    cursor = addDays(cursor, -1);
  }

  // 2. Best streak (walk forward from earliestLogDate to todayStr)
  let bestStreak = 0;
  let run = 0;
  cursor = earliestLogDate;
  while (cursor <= todayStr) {
    const log = logMap.get(cursor);
    const status = log?.status;
    const isToday = cursor === todayStr;

    if (status === 'done') {
      run++;
      if (run > bestStreak) bestStreak = run;
    } else if (status === 'rest') {
      // Preserves run without incrementing
    } else if (!isScheduledOnDate(habit, cursor)) {
      // Unscheduled day preserves run
    } else if (isToday) {
      // Today unchecked does not reset run
    } else {
      run = 0;
    }

    cursor = addDays(cursor, 1);
  }

  // 3. 30-day consistency %
  // Measure from the earliest logged date within the last 30 days so:
  // - backdated logs before `createdAt` properly include all subsequent scheduled days
  // - unscheduled bonus check-ins never fabricate a misleading 100% consistency score
  const thirtyStart = addDays(todayStr, -29);
  const windowStart = earliestLogDate > thirtyStart ? earliestLogDate : thirtyStart;

  const days = getDateRange(windowStart, todayStr);
  let scheduledDoneIn30 = 0;
  let scheduledEligibleIn30 = 0;

  for (const d of days) {
    if (!isScheduledOnDate(habit, d)) {
      // Bonus completions on unscheduled days count toward streak/total,
      // but never inflate scheduled 30-day consistency.
      continue;
    }

    const status = logMap.get(d)?.status;
    if (status === 'done') {
      scheduledDoneIn30++;
      scheduledEligibleIn30++;
    } else if (status === 'rest') {
      // Rest days are excluded from denominator (guilt-free)
    } else if (d !== todayStr) {
      scheduledEligibleIn30++;
    }
  }

  const consistency30d =
    scheduledEligibleIn30 === 0
      ? 0
      : Math.min(100, Math.round((scheduledDoneIn30 / scheduledEligibleIn30) * 100));

  return {
    currentStreak,
    bestStreak,
    consistency30d,
    totalCompletions,
    streakUnit: 'days',
  };
}

function computeWeeklyTargetStats(
  habit: Habit,
  logMap: Map<string, HabitLog>,
  todayStr: string,
  totalCompletions: number,
  earliestLogDate: string | null
): HabitStats {
  const target =
    habit.schedule.type === 'weekly_target' ? habit.schedule.target : 1;
  const currentWeekStart = getWeekStartMonday(todayStr);

  const weekCounts = new Map<string, { done: number; rest: number }>();
  for (const [date, log] of logMap.entries()) {
    if (date > todayStr) continue;
    const weekKey = getWeekStartMonday(date);
    const entry = weekCounts.get(weekKey) ?? { done: 0, rest: 0 };
    if (log.status === 'done') entry.done++;
    else if (log.status === 'rest') entry.rest++;
    weekCounts.set(weekKey, entry);
  }

  const currentWeekDone = weekCounts.get(currentWeekStart)?.done ?? 0;

  if (earliestLogDate === null) {
    return {
      currentStreak: 0,
      bestStreak: 0,
      consistency30d: 0,
      totalCompletions: 0,
      streakUnit: 'weeks',
      currentWeekDone: 0,
      currentWeekTarget: target,
    };
  }

  const earliestWeekStart = getWeekStartMonday(earliestLogDate);

  // 1. Current streak (in completed weeks)
  let currentStreak = 0;
  let weekCursor = currentWeekStart;
  while (weekCursor >= earliestWeekStart) {
    const counts = weekCounts.get(weekCursor) ?? { done: 0, rest: 0 };
    const isCurrentWeek = weekCursor === currentWeekStart;

    if (counts.done >= target) {
      currentStreak++;
    } else if (isCurrentWeek) {
      // Current incomplete week does NOT break the streak early
    } else if (counts.rest > 0 && counts.done + counts.rest >= target) {
      // Guilt-free rest days preserve the streak without inflating count
    } else {
      break;
    }

    weekCursor = addDays(weekCursor, -7);
  }

  // 2. Best streak (in completed weeks)
  let bestStreak = 0;
  let run = 0;
  weekCursor = earliestWeekStart;
  while (weekCursor <= currentWeekStart) {
    const counts = weekCounts.get(weekCursor) ?? { done: 0, rest: 0 };
    const isCurrentWeek = weekCursor === currentWeekStart;

    if (counts.done >= target) {
      run++;
      if (run > bestStreak) bestStreak = run;
    } else if (isCurrentWeek) {
      // Incomplete current week does not reset run
    } else if (counts.rest > 0 && counts.done + counts.rest >= target) {
      // Preserves run without incrementing
    } else {
      run = 0;
    }

    weekCursor = addDays(weekCursor, 7);
  }

  // 3. 30-day consistency %
  // Keep denominator anchored to at least 1 full weekly target so completing
  // 1/4 sessions on day 1 shows 25%, never a misleading 100%.
  const thirtyStart = addDays(todayStr, -29);
  const windowStart = earliestLogDate > thirtyStart ? earliestLogDate : thirtyStart;

  const days = getDateRange(windowStart, todayStr);
  let doneIn30 = 0;
  let restIn30 = 0;
  for (const d of days) {
    const status = logMap.get(d)?.status;
    if (status === 'done') doneIn30++;
    else if (status === 'rest') restIn30++;
  }

  const activeDays = Math.max(1, diffDays(windowStart, todayStr) + 1);
  const rawExpected =
    activeDays <= 7 ? target : Math.round((target / 7) * activeDays);
  const expected = Math.max(1, rawExpected - restIn30);
  const consistency30d =
    doneIn30 === 0 ? 0 : Math.min(100, Math.round((doneIn30 / expected) * 100));

  return {
    currentStreak,
    bestStreak,
    consistency30d,
    totalCompletions,
    streakUnit: 'weeks',
    currentWeekDone,
    currentWeekTarget: target,
  };
}

/**
 * Formats a streak number cleanly with its unit (e.g. "12d", "3w").
 */
export function formatStreakValue(value: number, unit: 'days' | 'weeks'): string {
  return unit === 'weeks' ? `${value}w` : `${value}d`;
}

/**
 * Cycles check-in state: empty -> done -> rest -> empty.
 */
export function getNextStatus(
  current: 'done' | 'rest' | undefined
): 'done' | 'rest' | null {
  if (!current) return 'done';
  if (current === 'done') return 'rest';
  return null;
}
