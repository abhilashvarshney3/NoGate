import { describe, expect, it } from 'vitest';
import {
  addDays,
  diffDays,
  formatLocalDate,
  getDateRange,
  getDayOfWeek,
  getWeekEndSunday,
  getWeekStartMonday,
  isValidDateString,
  parseLocalDate,
} from './date';

describe('date utilities (strict local calendar)', () => {
  it('formats local calendar dates as YYYY-MM-DD with zero-padding', () => {
    const d = new Date(2025, 0, 5, 23, 59, 0, 0);
    expect(formatLocalDate(d)).toBe('2025-01-05');

    const d2 = new Date(2025, 11, 31, 0, 1, 0, 0);
    expect(formatLocalDate(d2)).toBe('2025-12-31');
  });

  it('parses dates at local noon (12:00) to avoid DST rollover bugs', () => {
    const parsed = parseLocalDate('2025-03-09');
    expect(parsed.getFullYear()).toBe(2025);
    expect(parsed.getMonth()).toBe(2);
    expect(parsed.getDate()).toBe(9);
    expect(parsed.getHours()).toBe(12);
  });

  it('validates real calendar dates and rejects impossible ones', () => {
    expect(isValidDateString('2024-02-29')).toBe(true); // leap year
    expect(isValidDateString('2025-02-29')).toBe(false); // non-leap year
    expect(isValidDateString('2025-13-01')).toBe(false);
    expect(isValidDateString('2025-00-10')).toBe(false);
    expect(isValidDateString('25-01-01')).toBe(false);
    expect(isValidDateString('not-a-date')).toBe(false);
  });

  it('steps cleanly across month and year boundaries', () => {
    expect(addDays('2025-01-31', 1)).toBe('2025-02-01');
    expect(addDays('2025-03-01', -1)).toBe('2025-02-28');
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29'); // leap year
    expect(addDays('2025-12-31', 1)).toBe('2026-01-01');
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
  });

  it('computes exact signed day differences including across leap/year boundaries', () => {
    expect(diffDays('2025-12-30', '2026-01-02')).toBe(3);
    expect(diffDays('2026-01-02', '2025-12-30')).toBe(-3);
    expect(diffDays('2024-02-28', '2024-03-01')).toBe(2);
    expect(diffDays('2025-02-28', '2025-03-01')).toBe(1);
  });

  it('computes Monday-Sunday week bounds accurately', () => {
    // 2025-05-07 is a Wednesday
    expect(getDayOfWeek('2025-05-07')).toBe(3);
    expect(getWeekStartMonday('2025-05-07')).toBe('2025-05-05');
    expect(getWeekEndSunday('2025-05-07')).toBe('2025-05-11');

    // Sunday belongs to the week starting the prior Monday
    expect(getWeekStartMonday('2025-05-11')).toBe('2025-05-05');
    // Monday starts a new week
    expect(getWeekStartMonday('2025-05-12')).toBe('2025-05-12');
  });

  it('generates inclusive date ranges', () => {
    expect(getDateRange('2025-12-30', '2026-01-02')).toEqual([
      '2025-12-30',
      '2025-12-31',
      '2026-01-01',
      '2026-01-02',
    ]);
    expect(getDateRange('2025-05-10', '2025-05-08')).toEqual([]);
  });
});
