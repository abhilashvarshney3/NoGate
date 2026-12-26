import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  Check,
  Circle,
  Edit3,
  Flame,
  Minus,
  MoreHorizontal,
  Share2,
  Trash2,
  Trophy,
} from 'lucide-react';
import { HabitIconBadge } from '../icons';
import { buildLogMap, computeHabitStats, formatStreakValue } from '../streakEngine';
import {
  COLOR_MAP,
  formatScheduleLabel,
  type Habit,
  type HabitLog,
} from '../types';
import { HeatmapGrid } from './HeatmapGrid';
import { Last7DaysStrip } from './Last7DaysStrip';
import { MonthCalendarGrid } from './MonthCalendarGrid';

export type HabitViewMode = 'heatmap' | 'calendar';

interface HabitCardProps {
  habit: Habit;
  logs: HabitLog[];
  todayStr: string;
  viewMode: HabitViewMode;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onEdit: () => void;
  onToggleArchive: () => void;
  onDelete: () => void;
  onShare: () => void;
  onCycleDay: (dateStr: string) => void;
  onSelectDay: (dateStr: string) => void;
}

export const HabitCard: React.FC<HabitCardProps> = ({
  habit,
  logs,
  todayStr,
  viewMode,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  onEdit,
  onToggleArchive,
  onDelete,
  onShare,
  onCycleDay,
  onSelectDay,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuOpenUp, setMenuOpenUp] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const color = COLOR_MAP[habit.color];
  const logMap = useMemo(() => buildLogMap(habit.id, logs), [habit.id, logs]);
  const stats = useMemo(
    () => computeHabitStats(habit, logs, todayStr),
    [habit, logs, todayStr]
  );

  const todayStatus = logMap.get(todayStr)?.status;

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [menuOpen]);

  return (
    <article className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-zinc-300 dark:border-[#27272A] dark:bg-[#121215] dark:shadow-[0_1px_2px_rgba(0,0,0,0.45)] dark:hover:border-zinc-700 sm:p-5">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        {/* Left: Crisp Vector Icon Badge + Title + Inline Metrics */}
        <div className="flex min-w-0 items-start gap-3">
          <HabitIconBadge value={habit.emoji} color={habit.color} size="md" />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h3 className="truncate text-[15px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-base">
                {habit.name}
              </h3>
              <span className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
                {habit.category} · {formatScheduleLabel(habit.schedule)}
              </span>
              {habit.schedule.type === 'weekly_target' && (
                <span
                  className={`rounded-md border ${color.border} ${color.bgSoft} px-1.5 py-0.5 text-[11px] font-semibold ${color.text} tabular-nums`}
                >
                  {stats.currentWeekDone ?? 0}/
                  {stats.currentWeekTarget ?? habit.schedule.target} this week
                </span>
              )}
              {habit.archived && (
                <span className="rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                  Archived
                </span>
              )}
            </div>

            {/* Sleek Inline Metric Strip with crisp vector Flame & Trophy icons */}
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-zinc-600 tabular-nums dark:text-zinc-400">
              <span className="inline-flex items-center gap-1 font-medium">
                <Flame
                  className={`h-3.5 w-3.5 ${
                    stats.currentStreak > 0 ? color.text : 'text-zinc-400 dark:text-zinc-500'
                  }`}
                  aria-hidden="true"
                />
                <span
                  className={
                    stats.currentStreak > 0
                      ? `font-semibold ${color.text}`
                      : 'font-semibold text-zinc-800 dark:text-zinc-200'
                  }
                >
                  {formatStreakValue(stats.currentStreak, stats.streakUnit)}
                </span>{' '}
                streak
              </span>
              <span className="text-zinc-300 dark:text-zinc-700">•</span>
              <span className="inline-flex items-center gap-1">
                <Trophy
                  className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400"
                  aria-hidden="true"
                />
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                  {formatStreakValue(stats.bestStreak, stats.streakUnit)}
                </span>{' '}
                best
              </span>
              <span className="text-zinc-300 dark:text-zinc-700">•</span>
              <span>
                30d:{' '}
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                  {stats.consistency30d}%
                </span>
              </span>
              <span className="text-zinc-300 dark:text-zinc-700">•</span>
              <span>
                Total:{' '}
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                  {stats.totalCompletions}
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Right Controls: ONLY Today pill, Share icon, and ⋯ menu */}
        <div className="flex shrink-0 items-center gap-1.5 self-start sm:self-center">
          {/* Prominent 1-Tap Today Check-In Pill */}
          <button
            type="button"
            onClick={() => onCycleDay(todayStr)}
            aria-label={
              todayStatus === 'done'
                ? `${habit.name} done today. Click to mark as rest day.`
                : todayStatus === 'rest'
                  ? `${habit.name} marked as rest day. Click to clear.`
                  : `Mark ${habit.name} done today.`
            }
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition duration-150 active:scale-[0.95] focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100 ${
              todayStatus === 'done'
                ? `${color.bg} animate-tile-pop border-transparent text-white shadow-[0_1px_2px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.2)] hover:brightness-105`
                : todayStatus === 'rest'
                  ? 'rest-tile animate-tile-pop border-[#C8CDD5] text-zinc-700 hover:border-zinc-400 dark:border-[#45454F] dark:text-zinc-200'
                  : 'border-[#D5D9E0] bg-white text-zinc-800 hover:border-zinc-400 hover:bg-[#F6F7F9] dark:border-[#32323A] dark:bg-[#19191E] dark:text-zinc-200 dark:hover:border-zinc-500 dark:hover:bg-[#232329]'
            }`}
          >
            {todayStatus === 'done' ? (
              <>
                <Check className="h-3.5 w-3.5 stroke-[2.75]" />
                <span>Done Today</span>
              </>
            ) : todayStatus === 'rest' ? (
              <>
                <Minus className="h-3.5 w-3.5 stroke-[2.5]" />
                <span>Rest Day</span>
              </>
            ) : (
              <>
                <Circle className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" />
                <span>Mark Today</span>
              </>
            )}
          </button>

          {/* Share Card Icon Button */}
          <button
            type="button"
            onClick={onShare}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-zinc-500 transition hover:border-[#E5E7EB] hover:bg-[#F6F7F9] hover:text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-zinc-400 dark:hover:border-[#27272A] dark:hover:bg-[#1D1D23] dark:hover:text-zinc-100"
            title="Share streak card (PNG)"
            aria-label={`Share ${habit.name} streak card`}
          >
            <Share2 className="h-4 w-4" />
          </button>

          {/* ⋯ More Menu (auto-flips upward near viewport bottom to prevent clipping) */}
          <div ref={menuRef} className="relative">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => {
                if (!menuOpen && menuButtonRef.current) {
                  const rect = menuButtonRef.current.getBoundingClientRect();
                  const spaceBelow = window.innerHeight - rect.bottom;
                  setMenuOpenUp(spaceBelow < 220 && rect.top > 220);
                }
                setMenuOpen((v) => !v);
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-zinc-500 transition hover:border-[#E5E7EB] hover:bg-[#F6F7F9] hover:text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-zinc-400 dark:hover:border-[#27272A] dark:hover:bg-[#1D1D23] dark:hover:text-zinc-100"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label={`More actions for ${habit.name}`}
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className={`absolute right-0 z-40 w-44 animate-modal-in rounded-xl border border-[#E5E7EB] bg-white p-1 shadow-xl dark:border-[#27272A] dark:bg-[#18181B] ${
                  menuOpenUp ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
                }`}
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onEdit();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-zinc-700 transition hover:bg-[#F6F7F9] hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-[#232329] dark:hover:text-zinc-100"
                >
                  <Edit3 className="h-3.5 w-3.5 text-zinc-400" />
                  Edit Habit
                </button>

                {!habit.archived && (
                  <>
                    <button
                      type="button"
                      role="menuitem"
                      disabled={!canMoveUp}
                      onClick={() => {
                        setMenuOpen(false);
                        onMoveUp();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-zinc-700 transition hover:bg-[#F6F7F9] hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-35 dark:text-zinc-300 dark:hover:bg-[#232329] dark:hover:text-zinc-100"
                    >
                      <ArrowUp className="h-3.5 w-3.5 text-zinc-400" />
                      Move Up
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      disabled={!canMoveDown}
                      onClick={() => {
                        setMenuOpen(false);
                        onMoveDown();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-zinc-700 transition hover:bg-[#F6F7F9] hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-35 dark:text-zinc-300 dark:hover:bg-[#232329] dark:hover:text-zinc-100"
                    >
                      <ArrowDown className="h-3.5 w-3.5 text-zinc-400" />
                      Move Down
                    </button>
                  </>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onToggleArchive();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-zinc-700 transition hover:bg-[#F6F7F9] hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-[#232329] dark:hover:text-zinc-100"
                >
                  {habit.archived ? (
                    <>
                      <ArchiveRestore className="h-3.5 w-3.5 text-zinc-400" />
                      Restore
                    </>
                  ) : (
                    <>
                      <Archive className="h-3.5 w-3.5 text-zinc-400" />
                      Archive
                    </>
                  )}
                </button>

                <div className="my-1 border-t border-[#E5E7EB] dark:border-[#27272A]" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Last 7 Days Date Strip */}
      <div className="mt-4 border-t border-[#EFF1F4] pt-3.5 dark:border-[#1E1E24]">
        <Last7DaysStrip
          habit={habit}
          logMap={logMap}
          todayStr={todayStr}
          onCycleDay={onCycleDay}
          onOpenDetail={onSelectDay}
        />
      </div>

      {/* Main Visualization: Heatmap OR Month Calendar */}
      <div className="mt-3.5 border-t border-[#EFF1F4] pt-3.5 dark:border-[#1E1E24]">
        {viewMode === 'heatmap' ? (
          <HeatmapGrid
            habit={habit}
            logMap={logMap}
            todayStr={todayStr}
            onSelectDay={onSelectDay}
          />
        ) : (
          <MonthCalendarGrid
            habit={habit}
            logMap={logMap}
            todayStr={todayStr}
            onSelectDay={onSelectDay}
          />
        )}
      </div>
    </article>
  );
};
