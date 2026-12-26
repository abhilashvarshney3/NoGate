import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Habit, HabitLog } from '../tools/habit-grid/types';

export const DB_NAME = 'nogate_db';
export const DB_VERSION = 1;

export interface AppMetaEntry {
  key: string;
  value: unknown;
  updatedAt: string;
}

/**
 * Unified IndexedDB schema for NoGate.
 *
 * Future tools (e.g. Fasting, Expenses, Gym) can increment DB_VERSION and add
 * dedicated object stores here while optionally cross-linking records into
 * `habit_logs` via `sourceTool` and `sourceRefId`.
 */
export interface NoGateDBSchema extends DBSchema {
  habits: {
    key: string;
    value: Habit;
    indexes: {
      'by-order': number;
    };
  };
  habit_logs: {
    key: string;
    value: HabitLog;
    indexes: {
      'by-habit': string;
      'by-date': string;
      'by-habit-date': [string, string];
    };
  };
  app_meta: {
    key: string;
    value: AppMetaEntry;
  };
}

let dbPromise: Promise<IDBPDatabase<NoGateDBSchema>> | null = null;

export function getDB(): Promise<IDBPDatabase<NoGateDBSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<NoGateDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        if (oldVersion < 1) {
          const habitStore = db.createObjectStore('habits', { keyPath: 'id' });
          habitStore.createIndex('by-order', 'order');

          const logStore = db.createObjectStore('habit_logs', { keyPath: 'id' });
          logStore.createIndex('by-habit', 'habitId');
          logStore.createIndex('by-date', 'date');
          logStore.createIndex('by-habit-date', ['habitId', 'date'], {
            unique: true,
          });

          db.createObjectStore('app_meta', { keyPath: 'key' });
        }
        // Future migrations go here:
        // if (oldVersion < 2) { ... }
      },
    });
  }
  return dbPromise;
}

export async function getMeta<T>(key: string): Promise<T | undefined> {
  const db = await getDB();
  const entry = await db.get('app_meta', key);
  return entry ? (entry.value as T) : undefined;
}

export async function setMeta<T>(key: string, value: T): Promise<void> {
  const db = await getDB();
  await db.put('app_meta', {
    key,
    value,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteMeta(key: string): Promise<void> {
  const db = await getDB();
  await db.delete('app_meta', key);
}

/**
 * Notifies subscribed UI views (e.g. HabitGridPage, CategoryPage) when data
 * changes via backup restore or cross-component actions.
 */
export const DATA_CHANGED_EVENT = 'nogate:data-changed';

export function emitDataChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DATA_CHANGED_EVENT));
  }
}
