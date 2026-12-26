/**
 * Strict LOCAL calendar date utilities (YYYY-MM-DD).
 *
 * NEVER uses Date.toISOString().split('T')[0], which converts to UTC and causes
 * off-by-one day bugs across timezones. All arithmetic uses local noon (12:00)
 * timestamps to remain immune to DST transitions.
 */

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Formats a JS Date into local calendar YYYY-MM-DD.
 */
export function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

/**
 * Returns today's local calendar date as YYYY-MM-DD.
 */
export function getTodayLocal(): string {
  return formatLocalDate(new Date());
}

/**
 * Validates that a string is a real local calendar date in YYYY-MM-DD format.
 */
export function isValidDateString(dateStr: string): boolean {
  const match = DATE_RE.exec(dateStr);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(year, month - 1, day, 12, 0, 0, 0);
  return (
    d.getFullYear() === year &&
    d.getMonth() === month - 1 &&
    d.getDate() === day
  );
}

/**
 * Parses a YYYY-MM-DD string into a Date positioned at local noon (12:00:00).
 * Using local noon avoids 23-hour / 25-hour DST rollover bugs.
 */
export function parseLocalDate(dateStr: string): Date {
  const match = DATE_RE.exec(dateStr);
  if (!match) {
    throw new Error(`Invalid local date string: "${dateStr}"`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(year, month - 1, day, 12, 0, 0, 0);
  if (
    d.getFullYear() !== year ||
    d.getMonth() !== month - 1 ||
    d.getDate() !== day
  ) {
    throw new Error(`Non-existent calendar date: "${dateStr}"`);
  }
  return d;
}

/**
 * Adds (or subtracts) calendar days using local noon timestamps.
 */
export function addDays(dateStr: string, delta: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + delta);
  d.setHours(12, 0, 0, 0);
  return formatLocalDate(d);
}

/**
 * Returns the signed integer number of calendar days from `fromStr` to `toStr`.
 * Example: diffDays('2025-01-01', '2025-01-04') === 3.
 */
export function diffDays(fromStr: string, toStr: string): number {
  const a = parseLocalDate(fromStr);
  const b = parseLocalDate(toStr);
  // Convert to UTC midnight of the same local Y-M-D so DST offset changes can never skew division.
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / MS_PER_DAY);
}

/**
 * Returns day of week matching Date.prototype.getDay(): 0 = Sun ... 6 = Sat.
 */
export function getDayOfWeek(dateStr: string): number {
  return parseLocalDate(dateStr).getDay();
}

/**
 * Returns Monday-based day index: 0 = Mon, 1 = Tue, ..., 6 = Sun.
 */
export function getMondayIndex(dateStr: string): number {
  return (getDayOfWeek(dateStr) + 6) % 7;
}

/**
 * Returns the Monday YYYY-MM-DD of the week containing `dateStr`.
 */
export function getWeekStartMonday(dateStr: string): string {
  return addDays(dateStr, -getMondayIndex(dateStr));
}

/**
 * Returns the Sunday YYYY-MM-DD of the week containing `dateStr`.
 */
export function getWeekEndSunday(dateStr: string): string {
  return addDays(getWeekStartMonday(dateStr), 6);
}

/**
 * Returns an inclusive list of YYYY-MM-DD strings from `startStr` to `endStr`.
 */
export function getDateRange(startStr: string, endStr: string): string[] {
  if (startStr > endStr) return [];
  const total = diffDays(startStr, endStr);
  const result: string[] = [];
  for (let i = 0; i <= total; i++) {
    result.push(addDays(startStr, i));
  }
  return result;
}

/**
 * Compares two YYYY-MM-DD strings chronologically.
 */
export function compareDates(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

/**
 * Formats a YYYY-MM-DD string for UI display using local timezone semantics.
 */
export function formatDisplayDate(
  dateStr: string,
  options: Intl.DateTimeFormatOptions = {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }
): string {
  return parseLocalDate(dateStr).toLocaleDateString(undefined, options);
}

/**
 * Returns a short month name (e.g. "Jan", "Feb") for a YYYY-MM-DD string.
 */
export function getShortMonthLabel(dateStr: string): string {
  return parseLocalDate(dateStr).toLocaleDateString(undefined, {
    month: 'short',
  });
}

/**
 * Returns a local YYYY-MM-DD from an ISO timestamp string (e.g. createdAt).
 */
export function isoToLocalDate(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return getTodayLocal();
  }
  return formatLocalDate(parsed);
}
