import { describe, expect, it } from 'vitest';
import {
  buildCsvString,
  parseAndValidateBackup,
  resolveImportData,
} from './backup';
import type { Habit, HabitLog } from '../tools/habit-grid/types';

const sampleHabit: Habit = {
  id: 'h1',
  name: 'Morning Walk',
  emoji: '🚶',
  color: 'emerald',
  category: 'Health',
  schedule: { type: 'daily' },
  order: 0,
  archived: false,
  createdAt: '2025-01-01T08:00:00.000Z',
  updatedAt: '2025-01-01T08:00:00.000Z',
};

const sampleLog: HabitLog = {
  id: 'h1::2025-05-01',
  habitId: 'h1',
  date: '2025-05-01',
  status: 'done',
  note: 'Sunny walk, felt great',
  updatedAt: '2025-05-01T09:00:00.000Z',
};

describe('backup validation & merge/replace engine', () => {
  it('accepts a valid NoGate schema v1 backup JSON', () => {
    const json = JSON.stringify({
      app: 'NoGate',
      schemaVersion: 1,
      exportedAt: '2025-05-02T10:00:00.000Z',
      data: {
        habits: [sampleHabit],
        habit_logs: [sampleLog],
      },
    });

    const result = parseAndValidateBackup(json);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.payload.data.habits).toHaveLength(1);
      expect(result.payload.data.habit_logs).toHaveLength(1);
    }
  });

  it('rejects malformed or corrupt JSON without throwing', () => {
    const badJson = '{ not valid json';
    const result = parseAndValidateBackup(badJson);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain('Invalid JSON syntax');
    }

    const empty = parseAndValidateBackup('   ');
    expect(empty.ok).toBe(false);
  });

  it('rejects wrong app name, unsupported schema version, and dangling log references', () => {
    const wrongApp = parseAndValidateBackup(
      JSON.stringify({
        app: 'OtherApp',
        schemaVersion: 1,
        exportedAt: '2025-05-02T10:00:00.000Z',
        data: { habits: [], habit_logs: [] },
      })
    );
    expect(wrongApp.ok).toBe(false);

    const wrongVersion = parseAndValidateBackup(
      JSON.stringify({
        app: 'NoGate',
        schemaVersion: 99,
        exportedAt: '2025-05-02T10:00:00.000Z',
        data: { habits: [], habit_logs: [] },
      })
    );
    expect(wrongVersion.ok).toBe(false);

    const danglingLog = parseAndValidateBackup(
      JSON.stringify({
        app: 'NoGate',
        schemaVersion: 1,
        exportedAt: '2025-05-02T10:00:00.000Z',
        data: {
          habits: [sampleHabit],
          habit_logs: [
            {
              id: 'missing::2025-05-01',
              habitId: 'missing',
              date: '2025-05-01',
              status: 'done',
              updatedAt: '2025-05-01T09:00:00.000Z',
            },
          ],
        },
      })
    );
    expect(danglingLog.ok).toBe(false);
  });

  it('rejects invalid calendar dates and unknown colors/categories', () => {
    const badDate = parseAndValidateBackup(
      JSON.stringify({
        app: 'NoGate',
        schemaVersion: 1,
        exportedAt: '2025-05-02T10:00:00.000Z',
        data: {
          habits: [sampleHabit],
          habit_logs: [
            {
              id: 'h1::2025-02-30',
              habitId: 'h1',
              date: '2025-02-30',
              status: 'done',
              updatedAt: '2025-05-01T09:00:00.000Z',
            },
          ],
        },
      })
    );
    expect(badDate.ok).toBe(false);

    const badColor = parseAndValidateBackup(
      JSON.stringify({
        app: 'NoGate',
        schemaVersion: 1,
        exportedAt: '2025-05-02T10:00:00.000Z',
        data: {
          habits: [{ ...sampleHabit, color: 'neon-pink' }],
          habit_logs: [],
        },
      })
    );
    expect(badColor.ok).toBe(false);
  });

  it('merges existing and incoming records keeping newest updatedAt per key', () => {
    const secondHabit: Habit = {
      ...sampleHabit,
      id: 'h2',
      name: 'Read',
      order: 1,
    };

    const olderLog: HabitLog = {
      ...sampleLog,
      status: 'done',
      note: 'Old note',
      updatedAt: '2025-05-01T09:00:00.000Z',
    };
    const newerLog: HabitLog = {
      ...sampleLog,
      status: 'rest',
      note: 'Updated rest day',
      updatedAt: '2025-05-01T15:00:00.000Z',
    };

    const merged = resolveImportData(
      { habits: [sampleHabit], habit_logs: [olderLog] },
      { habits: [secondHabit], habit_logs: [newerLog] },
      'merge'
    );

    expect(merged.habits).toHaveLength(2);
    expect(merged.habit_logs).toHaveLength(1);
    expect(merged.habit_logs[0].status).toBe('rest');
    expect(merged.habit_logs[0].note).toBe('Updated rest day');
  });

  it('replaces all existing data in replace mode', () => {
    const incomingHabit: Habit = {
      ...sampleHabit,
      id: 'h-new',
      name: 'Fresh Habit',
      order: 0,
    };
    const replaced = resolveImportData(
      { habits: [sampleHabit], habit_logs: [sampleLog] },
      { habits: [incomingHabit], habit_logs: [] },
      'replace'
    );

    expect(replaced.habits).toEqual([incomingHabit]);
    expect(replaced.habit_logs).toEqual([]);
  });

  it('exports flat CSV with proper quoting for commas and quotes', () => {
    const csv = buildCsvString([sampleHabit], [sampleLog]);
    const lines = csv.split('\n');
    expect(lines[0]).toBe('date,habit_name,category,status,note');
    expect(lines[1]).toBe(
      '2025-05-01,Morning Walk,Health,done,"Sunny walk, felt great"'
    );
  });
});
