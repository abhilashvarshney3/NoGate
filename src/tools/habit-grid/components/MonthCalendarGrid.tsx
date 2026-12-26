import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  addDays,
  formatDisplayDate,
  formatLocalDate,
  getMondayIndex,
  parseLocalDate,
} from '../../../core/date';
import { isScheduledOnDate } from '../streakEngine';
import { COLOR_MAP, type Habit, type HabitLog } from '../types';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

interface MonthCalendarGridProps {
  habit: Habit;
  logMap: Map<string, HabitLog>;
  todayStr: string;
  onSelectDay: (dateStr: string) => void;
}

function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1, 12, 0, 0, 0);
  return formatLocalDate(d).slice(0, 7);
}

export const MonthCalendarGrid: React.FC<MonthCalendarGridProps> = ({
  habit,
  logMap,
  todayStr,
  onSelectDay,
}) => {
  const currentMonthKey = getMonthKey(todayStr);
  const [monthKey, setMonthKey] = useState<string>(currentMonthKey);
  const color = COLOR_MAP[habit.color];

  const isViewingCurrentMonth = monthKey === currentMonthKey;

  const { monthLabel, cells, doneCount, restCount } = useMemo(() => {
    const [year, month] = monthKey.split('-').map(Number);
    const firstDateStr = `${year}-${String(month).padStart(2, '0')}-01`;
    const firstDate = parseLocalDate(firstDateStr);
    const daysInMonth = new Date(year, month, 0, 12, 0, 0, 0).getDate();
    const leadingBlanks = getMondayIndex(firstDateStr);

    const gridCells: ({ dateStr: string; dayNum: number } | null)[] = [];
    for (let i = 0; i < leadingBlanks; i++) {
      gridCells.push(null);
    }

    let done = 0;
    let rest = 0;

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = addDays(firstDateStr, d - 1);
      gridCells.push({ dateStr, dayNum: d });
      const status = logMap.get(dateStr)?.status;
      if (status === 'done') done++;
      else if (status === 'rest') rest++;
    }

    const label = firstDate.toLocaleDateString(undefined, {
      month: 'long',
      year: 'numeric',
    });

    return {
      monthLabel: label,
      cells: gridCells,
      doneCount: done,
      restCount: rest,
    };
  }, [monthKey, logMap]);

  return (
    <div className="w-full">
      {/* Month header navigation */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMonthKey((m) => shiftMonth(m, -1))}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-300 dark:hover:bg-[#232329] dark:hover:text-zinc-100"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[132px] text-center text-sm font-semibold tracking-tight text-zinc-900 tabular-nums dark:text-zinc-100">
            {monthLabel}
          </span>
          <button
            type="button"
            disabled={isViewingCurrentMonth}
            onClick={() => setMonthKey((m) => shiftMonth(m, 1))}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-35 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-300 dark:hover:bg-[#232329] dark:hover:text-zinc-100"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {!isViewingCurrentMonth && (
          <button
            type="button"
            onClick={() => setMonthKey(currentMonthKey)}
            className="rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-300 dark:hover:bg-[#232329]"
          >
            Today
          </button>
        )}
      </div>

      {/* Weekday header */}
      <div className="mb-1.5 grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
        {WEEKDAYS.map((day) => (
          <div key={day} className="py-0.5">
            {day}
          </div>
        ))}
      </div>

      {/* Day tiles grid (1–31 always visible inside each rounded tile) */}
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((cell, idx) => {
          if (!cell) {
            return <div key={`blank-${idx}`} className="min-h-[42px] sm:min-h-[44px]" />;
          }

          const { dateStr, dayNum } = cell;
          const isFuture = dateStr > todayStr;
          const isToday = dateStr === todayStr;
          const log = logMap.get(dateStr);
          const status = log?.status;
          const note = log?.note?.trim();
          const hasNote = Boolean(note);
          const scheduled = isScheduledOnDate(habit, dateStr);

          const formattedDate = formatDisplayDate(dateStr, {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          });

          let tileClass =
            'border-transparent bg-[#E6E8EC] text-zinc-800 hover:border-zinc-400/70 dark:bg-[#232329] dark:text-zinc-200 dark:hover:border-zinc-500';
          if (isFuture) {
            tileClass =
              'cursor-not-allowed border-transparent bg-[#EFF1F4]/60 text-zinc-400 opacity-50 dark:bg-[#19191E] dark:text-zinc-600';
          } else if (status === 'done') {
            tileClass = `${color.bg} border-transparent text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:brightness-105`;
          } else if (status === 'rest') {
            tileClass =
              'rest-tile border-[#C8CDD5] text-zinc-700 hover:border-zinc-400 dark:border-[#45454F] dark:text-zinc-200';
          } else if (!scheduled) {
            tileClass =
              'border-dashed border-[#D8DCE3] bg-[#F6F7F9] text-zinc-400 hover:border-zinc-300 dark:border-[#27272A] dark:bg-[#17171B] dark:text-zinc-500';
          }

          const todayRing = isToday
            ? `ring-2 ${color.ringSolid} ring-offset-1 ring-offset-white dark:ring-offset-[#121215]`
            : '';

          return (
            <button
              key={dateStr}
              type="button"
              disabled={isFuture}
              onClick={() => onSelectDay(dateStr)}
              title={`${formattedDate}: ${
                isFuture
                  ? 'Future'
                  : status === 'done'
                    ? 'Done'
                    : status === 'rest'
                      ? 'Rest Day'
                      : 'Not done'
              }${hasNote ? ` — "${note}"` : ''}`}
              aria-label={`${habit.name}, ${formattedDate}: ${
                isFuture
                  ? 'Future date'
                  : status === 'done'
                    ? 'Done'
                    : status === 'rest'
                      ? 'Rest day'
                      : 'Not done'
              }`}
              className={`relative flex min-h-[42px] items-center justify-center rounded-xl border text-xs font-semibold tabular-nums transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100 sm:min-h-[44px] sm:text-[13px] ${tileClass} ${todayRing} ${
                !isFuture ? 'active:scale-[0.94]' : ''
              }`}
            >
              <span>{dayNum}</span>
              {hasNote && !isFuture && (
                <span
                  aria-hidden="true"
                  className={`absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full ${
                    status === 'done' ? 'bg-white' : 'bg-zinc-600 dark:bg-zinc-300'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Summary & legend */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
        <span className="tabular-nums">
          <strong className="font-semibold text-zinc-800 dark:text-zinc-200">
            {doneCount}
          </strong>{' '}
          done
          <span className="mx-1.5 text-zinc-300 dark:text-zinc-700">•</span>
          <strong className="font-semibold text-zinc-800 dark:text-zinc-200">
            {restCount}
          </strong>{' '}
          rest {restCount === 1 ? 'day' : 'days'}
        </span>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className={`h-2.5 w-2.5 rounded-[3px] ${color.bg}`} />
            Done
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="rest-tile h-2.5 w-2.5 rounded-[3px] border border-[#C8CDD5] dark:border-[#45454F]" />
            Rest
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="relative h-2.5 w-2.5 rounded-[3px] bg-[#E6E8EC] dark:bg-[#232329]">
              <span className="absolute right-[1px] top-[1px] h-[3px] w-[3px] rounded-full bg-zinc-600 dark:bg-zinc-300" />
            </span>
            Note
          </span>
        </div>
      </div>
    </div>
  );
};
