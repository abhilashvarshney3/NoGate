export type HabitStatus = 'done' | 'rest';

export type HabitColor =
  | 'emerald'
  | 'sky'
  | 'violet'
  | 'amber'
  | 'rose'
  | 'teal'
  | 'indigo'
  | 'orange';

export type HabitCategory = 'Health' | 'Mind' | 'Work' | 'Home' | 'Personal';

export type ScheduleType =
  | { type: 'daily' }
  | { type: 'specific_days'; days: number[] } // 0 = Sun, 1 = Mon, ..., 6 = Sat
  | { type: 'weekly_target'; target: number }; // 1 to 7 per Mon-Sun week

export interface Habit {
  id: string;
  name: string;
  emoji: string;
  color: HabitColor;
  category: HabitCategory;
  schedule: ScheduleType;
  order: number;
  archived: boolean;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface HabitLog {
  /** Composite key: `${habitId}::${date}` */
  id: string;
  habitId: string;
  /** Strict local calendar date YYYY-MM-DD */
  date: string;
  status: HabitStatus;
  note?: string;
  /**
   * Optional cross-tool reference so future NoGate tools (Fasting, Gym, Expenses)
   * can auto-log completions directly into habit_logs without schema changes.
   */
  sourceTool?: string;
  sourceRefId?: string;
  updatedAt: string;
}

export interface HabitStats {
  currentStreak: number;
  bestStreak: number;
  consistency30d: number;
  totalCompletions: number;
  streakUnit: 'days' | 'weeks';
  /** Populated for weekly_target schedules */
  currentWeekDone?: number;
  currentWeekTarget?: number;
}

export interface ColorPalette {
  id: HabitColor;
  label: string;
  hex: string;
  hexDark: string;
  bg: string;
  bgSoft: string;
  text: string;
  ring: string;
  border: string;
  ringSolid: string;
}

export const HABIT_COLORS: readonly ColorPalette[] = [
  {
    id: 'emerald',
    label: 'Emerald',
    hex: '#10b981',
    hexDark: '#34d399',
    bg: 'bg-emerald-500',
    bgSoft: 'bg-emerald-500/10',
    text: 'text-emerald-600 dark:text-emerald-400',
    ring: 'ring-emerald-500/30',
    border: 'border-emerald-500/40',
    ringSolid: 'ring-emerald-500',
  },
  {
    id: 'sky',
    label: 'Sky',
    hex: '#0ea5e9',
    hexDark: '#38bdf8',
    bg: 'bg-sky-500',
    bgSoft: 'bg-sky-500/10',
    text: 'text-sky-600 dark:text-sky-400',
    ring: 'ring-sky-500/30',
    border: 'border-sky-500/40',
    ringSolid: 'ring-sky-500',
  },
  {
    id: 'violet',
    label: 'Violet',
    hex: '#8b5cf6',
    hexDark: '#a78bfa',
    bg: 'bg-violet-500',
    bgSoft: 'bg-violet-500/10',
    text: 'text-violet-600 dark:text-violet-400',
    ring: 'ring-violet-500/30',
    border: 'border-violet-500/40',
    ringSolid: 'ring-violet-500',
  },
  {
    id: 'amber',
    label: 'Amber',
    hex: '#f59e0b',
    hexDark: '#fbbf24',
    bg: 'bg-amber-500',
    bgSoft: 'bg-amber-500/10',
    text: 'text-amber-600 dark:text-amber-400',
    ring: 'ring-amber-500/30',
    border: 'border-amber-500/40',
    ringSolid: 'ring-amber-500',
  },
  {
    id: 'rose',
    label: 'Rose',
    hex: '#f43f5e',
    hexDark: '#fb7185',
    bg: 'bg-rose-500',
    bgSoft: 'bg-rose-500/10',
    text: 'text-rose-600 dark:text-rose-400',
    ring: 'ring-rose-500/30',
    border: 'border-rose-500/40',
    ringSolid: 'ring-rose-500',
  },
  {
    id: 'teal',
    label: 'Teal',
    hex: '#14b8a6',
    hexDark: '#2dd4bf',
    bg: 'bg-teal-500',
    bgSoft: 'bg-teal-500/10',
    text: 'text-teal-600 dark:text-teal-400',
    ring: 'ring-teal-500/30',
    border: 'border-teal-500/40',
    ringSolid: 'ring-teal-500',
  },
  {
    id: 'indigo',
    label: 'Indigo',
    hex: '#6366f1',
    hexDark: '#818cf8',
    bg: 'bg-indigo-500',
    bgSoft: 'bg-indigo-500/10',
    text: 'text-indigo-600 dark:text-indigo-400',
    ring: 'ring-indigo-500/30',
    border: 'border-indigo-500/40',
    ringSolid: 'ring-indigo-500',
  },
  {
    id: 'orange',
    label: 'Orange',
    hex: '#f97316',
    hexDark: '#fb923c',
    bg: 'bg-orange-500',
    bgSoft: 'bg-orange-500/10',
    text: 'text-orange-600 dark:text-orange-400',
    ring: 'ring-orange-500/30',
    border: 'border-orange-500/40',
    ringSolid: 'ring-orange-500',
  },
] as const;

export const COLOR_MAP: Record<HabitColor, ColorPalette> = HABIT_COLORS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<HabitColor, ColorPalette>
);

export const HABIT_CATEGORIES: readonly HabitCategory[] = [
  'Health',
  'Mind',
  'Work',
  'Home',
  'Personal',
] as const;

export const WEEKDAY_LABELS_MON_FIRST: readonly { day: number; short: string; label: string }[] = [
  { day: 1, short: 'M', label: 'Mon' },
  { day: 2, short: 'T', label: 'Tue' },
  { day: 3, short: 'W', label: 'Wed' },
  { day: 4, short: 'T', label: 'Thu' },
  { day: 5, short: 'F', label: 'Fri' },
  { day: 6, short: 'S', label: 'Sat' },
  { day: 0, short: 'S', label: 'Sun' },
] as const;

export function makeLogId(habitId: string, date: string): string {
  return `${habitId}::${date}`;
}

export function formatScheduleLabel(schedule: ScheduleType): string {
  if (schedule.type === 'daily') return 'Every day';
  if (schedule.type === 'weekly_target') {
    return `${schedule.target}× / week`;
  }
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const sorted = [...schedule.days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  if (sorted.length === 7) return 'Every day';
  if (sorted.length === 5 && sorted.every((d) => d >= 1 && d <= 5)) return 'Weekdays';
  if (sorted.length === 2 && sorted.includes(0) && sorted.includes(6)) return 'Weekends';
  return sorted.map((d) => dayNames[d]).join(', ');
}
