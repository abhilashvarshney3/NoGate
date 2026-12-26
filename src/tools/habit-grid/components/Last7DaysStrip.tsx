import React, { useMemo, useRef } from 'react';
import { Check, Minus } from 'lucide-react';
import { addDays, formatDisplayDate } from '../../../core/date';
import { isScheduledOnDate } from '../streakEngine';
import { COLOR_MAP, type Habit, type HabitLog } from '../types';

interface Last7DaysStripProps {
  habit: Habit;
  logMap: Map<string, HabitLog>;
  todayStr: string;
  onCycleDay: (dateStr: string) => void;
  onOpenDetail: (dateStr: string) => void;
}

export const Last7DaysStrip: React.FC<Last7DaysStripProps> = ({
  habit,
  logMap,
  todayStr,
  onCycleDay,
  onOpenDetail,
}) => {
  const color = COLOR_MAP[habit.color];
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);

  const days = useMemo(() => {
    const list: {
      dateStr: string;
      weekday: string;
      dayNum: string;
      isToday: boolean;
      scheduled: boolean;
    }[] = [];
    for (let i = 6; i >= 0; i--) {
      const dateStr = addDays(todayStr, -i);
      const weekday = formatDisplayDate(dateStr, { weekday: 'short' });
      const dayNum = String(Number(dateStr.slice(8, 10)));
      list.push({
        dateStr,
        weekday,
        dayNum,
        isToday: i === 0,
        scheduled: isScheduledOnDate(habit, dateStr),
      });
    }
    return list;
  }, [todayStr, habit]);

  const clearTimer = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  return (
    <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
      {days.map(({ dateStr, weekday, dayNum, isToday, scheduled }) => {
        const log = logMap.get(dateStr);
        const status = log?.status;
        const hasNote = Boolean(log?.note && log.note.trim().length > 0);

        const isBonusDone = !scheduled && status === 'done';

        let pillClasses =
          'border-[#E5E7EB] bg-[#F6F7F9] text-zinc-700 hover:border-zinc-300 hover:bg-[#ECEEF2] dark:border-[#27272A] dark:bg-[#19191E] dark:text-zinc-300 dark:hover:border-zinc-600 dark:hover:bg-[#232329]';

        if (status === 'done') {
          pillClasses = `${color.bg} border-transparent text-white shadow-[0_1px_2px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.2)] hover:brightness-105`;
        } else if (status === 'rest') {
          pillClasses =
            'rest-tile border-[#C8CDD5] text-zinc-700 hover:border-zinc-400 dark:border-[#45454F] dark:text-zinc-200';
        } else if (!scheduled) {
          pillClasses =
            'border-dashed border-[#D8DCE3] bg-[#FAFBFD] text-zinc-400 hover:border-zinc-300 dark:border-[#27272A] dark:bg-[#121215] dark:text-zinc-500';
        }

        const todayRing = isToday
          ? `ring-2 ${color.ringSolid} ring-offset-1 ring-offset-white dark:ring-offset-[#121215]`
          : '';

        return (
          <div key={dateStr} className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={() => {
                if (longPressTriggeredRef.current) {
                  longPressTriggeredRef.current = false;
                  return;
                }
                onCycleDay(dateStr);
              }}
              onPointerDown={() => {
                longPressTriggeredRef.current = false;
                clearTimer();
                longPressTimerRef.current = window.setTimeout(() => {
                  longPressTriggeredRef.current = true;
                  onOpenDetail(dateStr);
                }, 460);
              }}
              onPointerUp={clearTimer}
              onPointerLeave={clearTimer}
              onPointerCancel={clearTimer}
              onContextMenu={(e) => {
                e.preventDefault();
                onOpenDetail(dateStr);
              }}
              title={`${formatDisplayDate(dateStr, {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              })}${
                isBonusDone
                  ? ' (Bonus — off schedule)'
                  : !scheduled
                    ? ' (Off schedule)'
                    : ''
              } — Click to cycle, hold or right-click for note`}
              aria-label={`${habit.name}, ${weekday} ${dayNum}: ${
                status === 'done'
                  ? isBonusDone
                    ? 'Done (bonus off-schedule day)'
                    : 'Done'
                  : status === 'rest'
                    ? 'Rest day'
                    : scheduled
                      ? 'Not done'
                      : 'Off schedule'
              }. Click to toggle.`}
              className={`relative flex min-h-[48px] w-full flex-col items-center justify-center rounded-xl border px-0.5 py-1.5 transition duration-150 active:scale-[0.94] focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100 sm:min-h-[50px] ${pillClasses} ${todayRing}`}
            >
              {/* Small note indicator (clicking still toggles, long-press/right-click opens note) */}
              {hasNote && (
                <span
                  aria-hidden="true"
                  className={`absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full ${
                    status === 'done' ? 'bg-white' : 'bg-zinc-600 dark:bg-zinc-300'
                  }`}
                />
              )}

              <span
                className={`text-[10px] font-medium leading-none ${
                  status === 'done'
                    ? 'text-white/85'
                    : !scheduled && !status
                      ? 'text-zinc-400/90 dark:text-zinc-500'
                      : isToday
                        ? 'text-zinc-900 dark:text-zinc-100'
                        : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                {weekday}
              </span>

              <div className="mt-1 flex items-center justify-center gap-0.5">
                {status === 'done' && (
                  <Check className="animate-tile-pop h-3 w-3 stroke-[3]" />
                )}
                {status === 'rest' && (
                  <Minus className="animate-tile-pop h-3 w-3 stroke-[2.75]" />
                )}
                <span className="text-xs font-semibold leading-none tabular-nums">
                  {dayNum}
                </span>
              </div>
            </button>

            {/* Subtle status indicator row: Today dot, "off" hint for unscheduled, or "bonus" */}
            <div className="flex h-3 items-center justify-center gap-1">
              {isToday && (
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${color.bg}`}
                />
              )}
              {isBonusDone ? (
                <span
                  className={`text-[9px] font-semibold uppercase leading-none tracking-tight sm:tracking-wide ${color.text}`}
                >
                  bonus
                </span>
              ) : !scheduled && !status ? (
                <span className="text-[9px] font-medium lowercase leading-none tracking-tight text-zinc-400 dark:text-zinc-500 sm:tracking-wide">
                  off
                </span>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
};
