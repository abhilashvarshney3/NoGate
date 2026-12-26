import { addDays, getDayOfWeek, getTodayLocal } from '../../core/date';
import { makeLogId, type Habit, type HabitLog } from './types';

/**
 * Generates 3 realistic habits with 45 days of local-date history so visitors
 * immediately experience the heatmap grid, guilt-free rest days, daily notes,
 * and flexible weekly targets.
 */
export function generateSampleData(todayStr: string = getTodayLocal()): {
  habits: Habit[];
  logs: HabitLog[];
} {
  const createdAtDate = addDays(todayStr, -45);
  const createdAtIso = `${createdAtDate}T08:00:00.000Z`;
  const nowIso = new Date().toISOString();

  const habits: Habit[] = [
    {
      id: 'sample-morning-walk',
      name: 'Morning Walk',
      emoji: 'footprints',
      color: 'emerald',
      category: 'Health',
      schedule: { type: 'daily' },
      order: 0,
      archived: false,
      isSample: true,
      createdAt: createdAtIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample-deep-reading',
      name: 'Read 20 Pages',
      emoji: 'book-open',
      color: 'indigo',
      category: 'Mind',
      schedule: { type: 'specific_days', days: [1, 2, 3, 4, 5] }, // Weekdays
      order: 1,
      archived: false,
      isSample: true,
      createdAt: createdAtIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample-strength-session',
      name: 'Strength Training',
      emoji: 'dumbbell',
      color: 'amber',
      category: 'Health',
      schedule: { type: 'weekly_target', target: 4 },
      order: 2,
      archived: false,
      isSample: true,
      createdAt: createdAtIso,
      updatedAt: nowIso,
    },
  ];

  const logs: HabitLog[] = [];

  const walkNotes: Record<number, string> = {
    1: 'Crisp air, 35 min around the park.',
    6: 'Listened to a podcast.',
    14: 'Long Sunday loop before coffee.',
    22: 'Rainy day — brisk indoor laps.',
    34: 'Met a friend for the first 2 km.',
  };

  const readNotes: Record<number, string> = {
    2: 'Finished chapter 4.',
    10: 'Great notes on habit loops.',
    19: 'Quiet hour before bed.',
    30: 'Started a new biography.',
  };

  // Walk (daily): strong active streak with occasional guilt-free rest days
  for (let offset = 44; offset >= 1; offset--) {
    const date = addDays(todayStr, -offset);
    if (offset === 18 || offset === 31) {
      logs.push({
        id: makeLogId('sample-morning-walk', date),
        habitId: 'sample-morning-walk',
        date,
        status: 'rest',
        note: offset === 18 ? 'Travel day — recovery rest.' : 'Heavy rain rest day.',
        updatedAt: nowIso,
      });
    } else if (offset === 39 || offset === 25) {
      // Missed day earlier to demonstrate best streak vs current streak
      continue;
    } else {
      logs.push({
        id: makeLogId('sample-morning-walk', date),
        habitId: 'sample-morning-walk',
        date,
        status: 'done',
        note: walkNotes[offset],
        updatedAt: nowIso,
      });
    }
  }

  // Read 20 Pages (weekdays): realistic Mon-Fri rhythm
  for (let offset = 44; offset >= 1; offset--) {
    const date = addDays(todayStr, -offset);
    const dow = getDayOfWeek(date);
    if (dow === 0 || dow === 6) continue; // unscheduled weekend

    if (offset === 12) {
      logs.push({
        id: makeLogId('sample-deep-reading', date),
        habitId: 'sample-deep-reading',
        date,
        status: 'rest',
        note: 'Late evening — skipped guilt-free.',
        updatedAt: nowIso,
      });
    } else if (offset === 29 || offset === 41) {
      continue;
    } else {
      logs.push({
        id: makeLogId('sample-deep-reading', date),
        habitId: 'sample-deep-reading',
        date,
        status: 'done',
        note: readNotes[offset],
        updatedAt: nowIso,
      });
    }
  }

  // Strength Training (4x / week): clustered naturally on Mon/Tue/Thu/Sat
  for (let offset = 44; offset >= 1; offset--) {
    const date = addDays(todayStr, -offset);
    const dow = getDayOfWeek(date);
    const isTrainingDay = dow === 1 || dow === 2 || dow === 4 || dow === 6;
    if (!isTrainingDay) continue;

    if (offset === 15) {
      logs.push({
        id: makeLogId('sample-strength-session', date),
        habitId: 'sample-strength-session',
        date,
        status: 'rest',
        note: 'Sore shoulder — mobility only.',
        updatedAt: nowIso,
      });
    } else if (offset === 36) {
      continue;
    } else {
      logs.push({
        id: makeLogId('sample-strength-session', date),
        habitId: 'sample-strength-session',
        date,
        status: 'done',
        note: dow === 6 ? 'Full body PR session!' : undefined,
        updatedAt: nowIso,
      });
    }
  }

  return { habits, logs };
}
