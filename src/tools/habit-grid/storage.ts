import {
  deleteMeta,
  emitDataChanged,
  getDB,
  getMeta,
  setMeta,
} from '../../core/db';
import {
  makeLogId,
  type Habit,
  type HabitLog,
  type HabitStatus,
} from './types';

export const SAMPLE_DATA_META_KEY = 'sample_data_active';

export async function getAllHabits(): Promise<Habit[]> {
  const db = await getDB();
  const habits = await db.getAll('habits');
  return habits.sort((a, b) => a.order - b.order);
}

export async function getAllHabitLogs(): Promise<HabitLog[]> {
  const db = await getDB();
  return db.getAll('habit_logs');
}

export async function isSampleDataActive(): Promise<boolean> {
  const flag = await getMeta<boolean>(SAMPLE_DATA_META_KEY);
  return flag === true;
}

export async function saveHabit(habit: Habit): Promise<void> {
  const db = await getDB();
  await db.put('habits', {
    ...habit,
    updatedAt: new Date().toISOString(),
  });
  emitDataChanged();
}

export async function saveHabitsOrder(orderedHabits: Habit[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('habits', 'readwrite');
  const now = new Date().toISOString();
  for (let i = 0; i < orderedHabits.length; i++) {
    await tx.store.put({
      ...orderedHabits[i],
      order: i,
      updatedAt: now,
    });
  }
  await tx.done;
  emitDataChanged();
}

export async function deleteHabitAndLogs(habitId: string): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['habits', 'habit_logs', 'app_meta'], 'readwrite');
  await tx.objectStore('habits').delete(habitId);

  const logIndex = tx.objectStore('habit_logs').index('by-habit');
  let cursor = await logIndex.openCursor(habitId);
  while (cursor) {
    await cursor.delete();
    cursor = await cursor.continue();
  }

  const remaining = await tx.objectStore('habits').getAll();
  if (!remaining.some((h) => h.isSample)) {
    await tx.objectStore('app_meta').delete(SAMPLE_DATA_META_KEY);
  }

  await tx.done;
  emitDataChanged();
}

export async function upsertHabitLog(
  habitId: string,
  date: string,
  status: HabitStatus,
  note?: string
): Promise<HabitLog> {
  const db = await getDB();
  const id = makeLogId(habitId, date);
  const existing = await db.get('habit_logs', id);
  const cleanedNote = note !== undefined ? note.trim() : existing?.note;

  const entry: HabitLog = {
    id,
    habitId,
    date,
    status,
    note: cleanedNote ? cleanedNote : undefined,
    sourceTool: existing?.sourceTool,
    sourceRefId: existing?.sourceRefId,
    updatedAt: new Date().toISOString(),
  };

  await db.put('habit_logs', entry);
  emitDataChanged();
  return entry;
}

export async function clearHabitLog(habitId: string, date: string): Promise<void> {
  const db = await getDB();
  await db.delete('habit_logs', makeLogId(habitId, date));
  emitDataChanged();
}

export async function loadSampleDataset(
  habits: Habit[],
  logs: HabitLog[]
): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['habits', 'habit_logs', 'app_meta'], 'readwrite');
  for (const h of habits) {
    await tx.objectStore('habits').put(h);
  }
  for (const l of logs) {
    await tx.objectStore('habit_logs',).put(l);
  }
  await tx.objectStore('app_meta').put({
    key: SAMPLE_DATA_META_KEY,
    value: true,
    updatedAt: new Date().toISOString(),
  });
  await tx.done;
  emitDataChanged();
}

export async function clearSampleDataset(): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['habits', 'habit_logs', 'app_meta'], 'readwrite');
  const allHabits = await tx.objectStore('habits').getAll();
  const sampleIds = new Set(allHabits.filter((h) => h.isSample).map((h) => h.id));

  for (const id of sampleIds) {
    await tx.objectStore('habits').delete(id);
  }

  const allLogs = await tx.objectStore('habit_logs').getAll();
  for (const log of allLogs) {
    if (sampleIds.has(log.habitId)) {
      await tx.objectStore('habit_logs').delete(log.id);
    }
  }

  await tx.objectStore('app_meta').delete(SAMPLE_DATA_META_KEY);
  await tx.done;
  emitDataChanged();
}

export async function clearSampleFlag(): Promise<void> {
  await deleteMeta(SAMPLE_DATA_META_KEY);
  emitDataChanged();
}

export async function getQuickHabitSummary(): Promise<{
  activeHabits: number;
  totalCompletions: number;
  hasData: boolean;
}> {
  const [habits, logs] = await Promise.all([getAllHabits(), getAllHabitLogs()]);
  const activeHabits = habits.filter((h) => !h.archived).length;
  const totalCompletions = logs.filter((l) => l.status === 'done').length;
  return {
    activeHabits,
    totalCompletions,
    hasData: habits.length > 0,
  };
}

export { setMeta };
