import { emitDataChanged, getDB } from './db';
import { isValidDateString } from './date';
import {
  HABIT_CATEGORIES,
  HABIT_COLORS,
  makeLogId,
  type Habit,
  type HabitCategory,
  type HabitColor,
  type HabitLog,
  type ScheduleType,
} from '../tools/habit-grid/types';

export const BACKUP_APP_NAME = 'NoGate';
export const BACKUP_SCHEMA_VERSION = 1;

export interface BackupPayload {
  app: typeof BACKUP_APP_NAME;
  schemaVersion: typeof BACKUP_SCHEMA_VERSION;
  exportedAt: string;
  data: {
    habits: Habit[];
    habit_logs: HabitLog[];
  };
}

export type ParseBackupResult =
  | { ok: true; payload: BackupPayload }
  | { ok: false; error: string };

const VALID_COLORS = new Set<string>(HABIT_COLORS.map((c) => c.id));
const VALID_CATEGORIES = new Set<string>(HABIT_CATEGORIES);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidSchedule(value: unknown): value is ScheduleType {
  if (!isRecord(value) || typeof value.type !== 'string') return false;
  if (value.type === 'daily') return true;
  if (value.type === 'specific_days') {
    return (
      Array.isArray(value.days) &&
      value.days.length > 0 &&
      value.days.every(
        (d) => typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 6
      )
    );
  }
  if (value.type === 'weekly_target') {
    return (
      typeof value.target === 'number' &&
      Number.isInteger(value.target) &&
      value.target >= 1 &&
      value.target <= 7
    );
  }
  return false;
}

function validateHabit(raw: unknown, index: number): Habit | string {
  if (!isRecord(raw)) return `Habit at index ${index} is not an object.`;
  if (typeof raw.id !== 'string' || raw.id.trim().length === 0) {
    return `Habit at index ${index} is missing a valid "id".`;
  }
  if (typeof raw.name !== 'string' || raw.name.trim().length === 0) {
    return `Habit "${raw.id}" is missing a valid "name".`;
  }
  if (typeof raw.emoji !== 'string' || raw.emoji.trim().length === 0) {
    return `Habit "${raw.name}" is missing a valid "emoji".`;
  }
  if (typeof raw.color !== 'string' || !VALID_COLORS.has(raw.color)) {
    return `Habit "${raw.name}" has an unrecognized color "${String(raw.color)}".`;
  }
  if (typeof raw.category !== 'string' || !VALID_CATEGORIES.has(raw.category)) {
    return `Habit "${raw.name}" has an unrecognized category "${String(raw.category)}".`;
  }
  if (!isValidSchedule(raw.schedule)) {
    return `Habit "${raw.name}" has an invalid schedule definition.`;
  }
  if (typeof raw.order !== 'number' || !Number.isFinite(raw.order)) {
    return `Habit "${raw.name}" has an invalid "order" value.`;
  }
  if (typeof raw.archived !== 'boolean') {
    return `Habit "${raw.name}" is missing a boolean "archived" flag.`;
  }

  const nowIso = new Date().toISOString();
  const normalizedSchedule: ScheduleType =
    raw.schedule.type === 'specific_days'
      ? {
          type: 'specific_days',
          days: Array.from(new Set(raw.schedule.days)),
        }
      : raw.schedule.type === 'weekly_target'
        ? { type: 'weekly_target', target: raw.schedule.target }
        : { type: 'daily' };

  return {
    id: raw.id,
    name: raw.name.trim(),
    emoji: raw.emoji,
    color: raw.color as HabitColor,
    category: raw.category as HabitCategory,
    schedule: normalizedSchedule,
    order: raw.order,
    archived: raw.archived,
    isSample: typeof raw.isSample === 'boolean' ? raw.isSample : false,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : nowIso,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : nowIso,
  };
}

function validateHabitLog(
  raw: unknown,
  index: number,
  habitIds: Set<string>
): HabitLog | string {
  if (!isRecord(raw)) return `Log at index ${index} is not an object.`;
  if (typeof raw.habitId !== 'string' || !habitIds.has(raw.habitId)) {
    return `Log at index ${index} references unknown habitId "${String(raw.habitId)}".`;
  }
  if (typeof raw.date !== 'string' || !isValidDateString(raw.date)) {
    return `Log at index ${index} has invalid calendar date "${String(raw.date)}".`;
  }
  if (raw.status !== 'done' && raw.status !== 'rest') {
    return `Log at index ${index} has invalid status "${String(raw.status)}".`;
  }
  if (raw.note !== undefined && typeof raw.note !== 'string') {
    return `Log at index ${index} has a non-string "note".`;
  }
  if (raw.sourceTool !== undefined && typeof raw.sourceTool !== 'string') {
    return `Log at index ${index} has a non-string "sourceTool".`;
  }
  if (raw.sourceRefId !== undefined && typeof raw.sourceRefId !== 'string') {
    return `Log at index ${index} has a non-string "sourceRefId".`;
  }

  return {
    id: makeLogId(raw.habitId, raw.date),
    habitId: raw.habitId,
    date: raw.date,
    status: raw.status,
    note: raw.note ? raw.note.trim() : undefined,
    sourceTool: raw.sourceTool,
    sourceRefId: raw.sourceRefId,
    updatedAt:
      typeof raw.updatedAt === 'string'
        ? raw.updatedAt
        : new Date().toISOString(),
  };
}

/**
 * Strictly parses and validates a JSON backup string.
 * Never throws unhandled errors.
 */
export function parseAndValidateBackup(jsonText: string): ParseBackupResult {
  if (typeof jsonText !== 'string' || jsonText.trim().length === 0) {
    return { ok: false, error: 'The selected file is empty.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return {
      ok: false,
      error: 'Invalid JSON syntax. Please select a valid NoGate backup file.',
    };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'Backup root must be a JSON object.' };
  }

  if (parsed.app !== BACKUP_APP_NAME) {
    return {
      ok: false,
      error: `Invalid backup file: expected app "${BACKUP_APP_NAME}".`,
    };
  }

  if (parsed.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Unsupported schemaVersion "${String(parsed.schemaVersion)}". Expected version ${BACKUP_SCHEMA_VERSION}.`,
    };
  }

  if (typeof parsed.exportedAt !== 'string' || parsed.exportedAt.length === 0) {
    return {
      ok: false,
      error: 'Backup file is missing a valid "exportedAt" timestamp.',
    };
  }

  if (!isRecord(parsed.data)) {
    return {
      ok: false,
      error: 'Backup file is missing the "data" object.',
    };
  }

  if (!Array.isArray(parsed.data.habits)) {
    return {
      ok: false,
      error: 'Backup file is missing a valid "data.habits" array.',
    };
  }

  if (!Array.isArray(parsed.data.habit_logs)) {
    return {
      ok: false,
      error: 'Backup file is missing a valid "data.habit_logs" array.',
    };
  }

  const habits: Habit[] = [];
  const habitIds = new Set<string>();
  for (let i = 0; i < parsed.data.habits.length; i++) {
    const validated = validateHabit(parsed.data.habits[i], i);
    if (typeof validated === 'string') {
      return { ok: false, error: validated };
    }
    if (habitIds.has(validated.id)) {
      return {
        ok: false,
        error: `Duplicate habit id "${validated.id}" found in backup.`,
      };
    }
    habitIds.add(validated.id);
    habits.push(validated);
  }

  const habit_logs: HabitLog[] = [];
  for (let i = 0; i < parsed.data.habit_logs.length; i++) {
    const validated = validateHabitLog(parsed.data.habit_logs[i], i, habitIds);
    if (typeof validated === 'string') {
      return { ok: false, error: validated };
    }
    habit_logs.push(validated);
  }

  return {
    ok: true,
    payload: {
      app: BACKUP_APP_NAME,
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: parsed.exportedAt,
      data: {
        habits,
        habit_logs,
      },
    },
  };
}

/**
 * Pure merge / replace resolver (easily unit-tested without IndexedDB).
 */
export function resolveImportData(
  existing: { habits: Habit[]; habit_logs: HabitLog[] },
  incoming: { habits: Habit[]; habit_logs: HabitLog[] },
  mode: 'merge' | 'replace'
): { habits: Habit[]; habit_logs: HabitLog[] } {
  if (mode === 'replace') {
    return {
      habits: [...incoming.habits].sort((a, b) => a.order - b.order),
      habit_logs: [...incoming.habit_logs],
    };
  }

  const habitMap = new Map<string, Habit>();
  for (const h of existing.habits) {
    habitMap.set(h.id, h);
  }
  for (const h of incoming.habits) {
    const current = habitMap.get(h.id);
    if (!current || h.updatedAt >= current.updatedAt) {
      habitMap.set(h.id, h);
    }
  }

  const logMap = new Map<string, HabitLog>();
  for (const l of existing.habit_logs) {
    logMap.set(makeLogId(l.habitId, l.date), l);
  }
  for (const l of incoming.habit_logs) {
    const key = makeLogId(l.habitId, l.date);
    const current = logMap.get(key);
    if (!current || l.updatedAt >= current.updatedAt) {
      logMap.set(key, { ...l, id: key });
    }
  }

  const mergedHabits = Array.from(habitMap.values())
    .sort((a, b) => a.order - b.order)
    .map((h, idx) => ({ ...h, order: idx }));

  return {
    habits: mergedHabits,
    habit_logs: Array.from(logMap.values()),
  };
}

/**
 * Builds a universal versioned JSON backup object from current IndexedDB state.
 */
export async function createBackupPayload(): Promise<BackupPayload> {
  const db = await getDB();
  const [habits, habit_logs] = await Promise.all([
    db.getAll('habits'),
    db.getAll('habit_logs'),
  ]);

  habits.sort((a, b) => a.order - b.order);
  habit_logs.sort((a, b) =>
    a.date === b.date ? a.habitId.localeCompare(b.habitId) : a.date.localeCompare(b.date)
  );

  return {
    app: BACKUP_APP_NAME,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      habits,
      habit_logs,
    },
  };
}

/**
 * Applies a validated backup payload atomically inside a single readwrite transaction.
 */
export async function applyBackupPayload(
  payload: BackupPayload,
  mode: 'merge' | 'replace'
): Promise<{ habitsCount: number; logsCount: number }> {
  const db = await getDB();
  const tx = db.transaction(['habits', 'habit_logs', 'app_meta'], 'readwrite');
  const habitStore = tx.objectStore('habits');
  const logStore = tx.objectStore('habit_logs');
  const metaStore = tx.objectStore('app_meta');

  const [existingHabits, existingLogs] = await Promise.all([
    habitStore.getAll(),
    logStore.getAll(),
  ]);

  const resolved = resolveImportData(
    { habits: existingHabits, habit_logs: existingLogs },
    payload.data,
    mode
  );

  if (mode === 'replace') {
    await habitStore.clear();
    await logStore.clear();
  }

  for (const h of resolved.habits) {
    await habitStore.put(h);
  }
  for (const l of resolved.habit_logs) {
    await logStore.put(l);
  }

  // Update sample-data flag accurately based on resulting records
  const hasSamples = resolved.habits.some((h) => h.isSample);
  if (hasSamples) {
    await metaStore.put({
      key: 'sample_data_active',
      value: true,
      updatedAt: new Date().toISOString(),
    });
  } else if (mode === 'replace') {
    await metaStore.delete('sample_data_active');
  }

  await tx.done;
  emitDataChanged();

  return {
    habitsCount: resolved.habits.length,
    logsCount: resolved.habit_logs.length,
  };
}

function escapeCsvCell(value: string): string {
  if (
    value.includes(',') ||
    value.includes('"') ||
    value.includes('\n') ||
    value.includes('\r')
  ) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Generates a clean flat CSV: date,habit_name,category,status,note
 */
export function buildCsvString(habits: Habit[], logs: HabitLog[]): string {
  const habitById = new Map<string, Habit>(habits.map((h) => [h.id, h]));
  const sortedLogs = [...logs].sort((a, b) =>
    a.date === b.date ? a.habitId.localeCompare(b.habitId) : b.date.localeCompare(a.date)
  );

  const lines: string[] = ['date,habit_name,category,status,note'];
  for (const log of sortedLogs) {
    const habit = habitById.get(log.habitId);
    if (!habit) continue;
    lines.push(
      [
        escapeCsvCell(log.date),
        escapeCsvCell(habit.name),
        escapeCsvCell(habit.category),
        escapeCsvCell(log.status),
        escapeCsvCell(log.note ?? ''),
      ].join(',')
    );
  }

  return lines.join('\n');
}

export async function exportCsvString(): Promise<string> {
  const db = await getDB();
  const [habits, logs] = await Promise.all([
    db.getAll('habits'),
    db.getAll('habit_logs'),
  ]);
  return buildCsvString(habits, logs);
}

export function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
