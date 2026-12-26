import React from 'react';
import { Check, Minus } from 'lucide-react';
import { formatDisplayDate } from '../../../core/date';
import { HabitIcon } from '../icons';
import { buildLogMap, computeHabitStats, isScheduledOnDate } from '../streakEngine';
import { COLOR_MAP, type Habit, type HabitLog } from '../types';

interface TodayCheckInBarProps {
  habits: Habit[];
  logs: HabitLog[];
  todayStr: string;
  onCycleToday: (habitId: string) => void;
}

export const TodayCheckInBar: React.FC<TodayCheckInBarProps> = ({
  habits,
  logs,
  todayStr,
  onCycleToday,
}) => {
  const scheduledToday = habits.filter(
    (h) => !h.archived && isScheduledOnDate(h, todayStr)
  );

  if (scheduledToday.length === 0) {
    return null;
  }

  const completedToday = scheduledToday.filter((h) => {
    const status = buildLogMap(h.id, logs).get(todayStr)?.status;
    return status === 'done' || status === 'rest';
  }).length;

  return (
    <section
      aria-label="Today's check-in"
      className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/70 sm:p-5"
    >
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Today&apos;s Check-In
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {formatDisplayDate(todayStr, {
              weekday: 'long',
              month: 'short',
              day: 'numeric',
            })}
            <span className="mx-1.5 text-zinc-300 dark:text-zinc-700">•</span>
            Tap to cycle: Empty → Done → Rest
          </p>
        </div>
        <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 tabular-nums dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
          {completedToday}/{scheduledToday.length} checked
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {scheduledToday.map((habit) => {
          const color = COLOR_MAP[habit.color];
          const log = buildLogMap(habit.id, logs).get(todayStr);
          const status = log?.status;
          const isWeekly = habit.schedule.type === 'weekly_target';
          const stats = isWeekly
            ? computeHabitStats(habit, logs, todayStr)
            : null;

          return (
            <button
              key={habit.id}
              type="button"
              onClick={() => onCycleToday(habit.id)}
              className={`group flex min-h-[52px] w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition active:scale-[0.98] ${
                status === 'done'
                  ? `${color.border} ${color.bgSoft}`
                  : status === 'rest'
                    ? 'border-zinc-300 bg-zinc-100/70 dark:border-zinc-700 dark:bg-zinc-800/50'
                    : 'border-zinc-200 bg-zinc-50/70 hover:border-zinc-300 hover:bg-zinc-100/70 dark:border-zinc-800 dark:bg-zinc-950/60 dark:hover:border-zinc-700 dark:hover:bg-zinc-800/60'
              }`}
              aria-label={`${habit.name}: ${
                status === 'done'
                  ? 'Done'
                  : status === 'rest'
                    ? 'Rest day'
                    : 'Not done yet'
              }. Tap to toggle.`}
            >
              {/* State tile */}
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition ${
                  status === 'done'
                    ? `${color.bg} animate-pop-in text-white shadow-sm`
                    : status === 'rest'
                      ? 'rest-tile animate-pop-in border border-zinc-400/60 text-zinc-600 dark:border-zinc-500 dark:text-zinc-300'
                      : 'border border-zinc-300 bg-white dark:border-zinc-700 dark:bg-zinc-900'
                }`}
              >
                {status === 'done' && <Check className="h-4 w-4 stroke-[2.5]" />}
                {status === 'rest' && <Minus className="h-3.5 w-3.5 stroke-[2.5]" />}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <HabitIcon value={habit.emoji} className={`h-3.5 w-3.5 shrink-0 ${color.text}`} />
                  <span
                    className={`truncate text-sm font-medium ${
                      status === 'done'
                        ? 'text-zinc-900 dark:text-zinc-100'
                        : status === 'rest'
                          ? 'text-zinc-600 dark:text-zinc-300'
                          : 'text-zinc-800 dark:text-zinc-200'
                    }`}
                  >
                    {habit.name}
                  </span>
                </div>
                {isWeekly && stats && (
                  <p className="mt-0.5 text-[11px] font-medium text-zinc-500 tabular-nums dark:text-zinc-400">
                    {stats.currentWeekDone}/{stats.currentWeekTarget} this week
                  </p>
                )}
                {!isWeekly && status === 'rest' && (
                  <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                    Rest day • streak protected
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
