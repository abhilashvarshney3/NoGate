import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  LayoutGrid,
  Plus,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AppShell } from '../../../core/components/AppShell';
import { useToast } from '../../../core/components/Toast';
import { formatDisplayDate, getTodayLocal } from '../../../core/date';
import { DATA_CHANGED_EVENT } from '../../../core/db';
import { generateSampleData } from '../sampleData';
import {
  clearHabitLog,
  clearSampleDataset,
  deleteHabitAndLogs,
  getAllHabitLogs,
  getAllHabits,
  isSampleDataActive,
  loadSampleDataset,
  saveHabit,
  saveHabitsOrder,
  upsertHabitLog,
} from '../storage';
import { buildLogMap, getNextStatus, isScheduledOnDate } from '../streakEngine';
import type {
  Habit,
  HabitCategory,
  HabitColor,
  HabitLog,
  HabitStatus,
  ScheduleType,
} from '../types';
import { DayDetailPopover } from './DayDetailPopover';
import { DeleteConfirmModal } from './DeleteConfirmModal';
import { EmptyState } from './EmptyState';
import { HabitCard, type HabitViewMode } from './HabitCard';
import { HabitFormModal } from './HabitFormModal';
import { ShareCardModal } from './ShareCardModal';

const VIEW_MODE_STORAGE_KEY = 'nogate-habit-view-mode';

function getInitialViewMode(): HabitViewMode {
  if (typeof window === 'undefined') return 'heatmap';
  try {
    const saved = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    return saved === 'calendar' ? 'calendar' : 'heatmap';
  } catch {
    return 'heatmap';
  }
}

function makeHabitId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `habit-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export const HabitGridPage: React.FC = () => {
  const { showToast } = useToast();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<HabitLog[]>([]);
  const [sampleActive, setSampleActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingSamples, setLoadingSamples] = useState(false);
  const [filterMode, setFilterMode] = useState<'active' | 'archived'>('active');
  const [viewMode, setViewMode] = useState<HabitViewMode>(getInitialViewMode);
  const [todayStr, setTodayStr] = useState<string>(() => getTodayLocal());

  // Modals / popovers
  const [formOpen, setFormOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [deletingHabit, setDeletingHabit] = useState<Habit | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareTargetId, setShareTargetId] = useState<string>('all');
  const [dayDetail, setDayDetail] = useState<{
    habit: Habit;
    dateStr: string;
  } | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, viewMode);
    } catch {
      // Ignore storage failures
    }
  }, [viewMode]);

  const loadData = useCallback(async () => {
    try {
      const [allHabits, allLogs, hasSample] = await Promise.all([
        getAllHabits(),
        getAllHabitLogs(),
        isSampleDataActive(),
      ]);
      setHabits(allHabits);
      setLogs(allLogs);
      setSampleActive(hasSample && allHabits.some((h) => h.isSample));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
    const handler = () => {
      void loadData();
    };
    window.addEventListener(DATA_CHANGED_EVENT, handler);
    return () => window.removeEventListener(DATA_CHANGED_EVENT, handler);
  }, [loadData]);

  // Refresh local date if tab stays open past midnight
  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = getTodayLocal();
      setTodayStr((prev) => (prev === now ? prev : now));
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const activeHabits = useMemo(
    () => habits.filter((h) => !h.archived).sort((a, b) => a.order - b.order),
    [habits]
  );
  const archivedHabits = useMemo(
    () => habits.filter((h) => h.archived).sort((a, b) => a.order - b.order),
    [habits]
  );

  // If user unarchives the last archived habit, fall back to active filter
  useEffect(() => {
    if (filterMode === 'archived' && archivedHabits.length === 0) {
      setFilterMode('active');
    }
  }, [filterMode, archivedHabits.length]);

  // Quick completion pill summary for Today (distinguishes scheduled vs bonus completions)
  const todayProgress = useMemo(() => {
    let scheduledTotal = 0;
    let scheduledDone = 0;
    let bonusDone = 0;

    for (const h of activeHabits) {
      const status = buildLogMap(h.id, logs).get(todayStr)?.status;
      if (isScheduledOnDate(h, todayStr)) {
        scheduledTotal++;
        if (status === 'done' || status === 'rest') {
          scheduledDone++;
        }
      } else if (status === 'done') {
        bonusDone++;
      }
    }

    return { scheduledDone, scheduledTotal, bonusDone };
  }, [activeHabits, logs, todayStr]);

  const handleLoadSamples = async () => {
    setLoadingSamples(true);
    try {
      const { habits: sampleHabits, logs: sampleLogs } = generateSampleData(todayStr);
      await loadSampleDataset(sampleHabits, sampleLogs);
      showToast('Loaded 3 sample habits with 45-day history', 'info');
    } finally {
      setLoadingSamples(false);
    }
  };

  const handleClearSamples = async () => {
    await clearSampleDataset();
    showToast('Sample data cleared', 'info');
  };

  const handleSaveHabitForm = async (data: {
    name: string;
    emoji: string;
    color: HabitColor;
    category: HabitCategory;
    schedule: ScheduleType;
  }) => {
    const nowIso = new Date().toISOString();
    if (editingHabit) {
      await saveHabit({
        ...editingHabit,
        ...data,
        updatedAt: nowIso,
      });
      showToast(`Updated "${data.name}"`);
    } else {
      const maxOrder = habits.reduce((max, h) => Math.max(max, h.order), -1);
      await saveHabit({
        id: makeHabitId(),
        ...data,
        order: maxOrder + 1,
        archived: false,
        isSample: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      showToast(`Created "${data.name}"`);
    }
    setEditingHabit(null);
  };

  const handleCycleDay = async (habitId: string, dateStr: string) => {
    const log = buildLogMap(habitId, logs).get(dateStr);
    const next = getNextStatus(log?.status);
    if (next === null) {
      await clearHabitLog(habitId, dateStr);
    } else {
      await upsertHabitLog(habitId, dateStr, next);
    }
  };

  const handleSaveDayDetail = async (
    habitId: string,
    dateStr: string,
    status: HabitStatus,
    note: string
  ) => {
    await upsertHabitLog(habitId, dateStr, status, note);
  };

  const handleClearDayDetail = async (habitId: string, dateStr: string) => {
    await clearHabitLog(habitId, dateStr);
  };

  const handleMove = async (habitId: string, direction: -1 | 1) => {
    const idx = activeHabits.findIndex((h) => h.id === habitId);
    const targetIdx = idx + direction;
    if (idx === -1 || targetIdx < 0 || targetIdx >= activeHabits.length) return;

    const reordered = [...activeHabits];
    const [item] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, item);
    await saveHabitsOrder([...reordered, ...archivedHabits]);
  };

  const handleToggleArchive = async (habit: Habit) => {
    const nextArchived = !habit.archived;
    await saveHabit({
      ...habit,
      archived: nextArchived,
      updatedAt: new Date().toISOString(),
    });
    showToast(
      nextArchived ? `Archived "${habit.name}"` : `Restored "${habit.name}"`,
      'info'
    );
  };

  const handleConfirmDelete = async (habitId: string) => {
    const target = habits.find((h) => h.id === habitId);
    await deleteHabitAndLogs(habitId);
    showToast(target ? `Deleted "${target.name}"` : 'Habit deleted', 'info');
  };

  const existingDayLog = dayDetail
    ? buildLogMap(dayDetail.habit.id, logs).get(dayDetail.dateStr)
    : undefined;

  const formattedToday = formatDisplayDate(todayStr, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <AppShell
      breadcrumbs={[
        { label: 'NoGate', to: '/' },
        { label: 'Everyday Admin', to: '/everyday' },
        { label: 'Habit Grid' },
      ]}
    >
      <div className="space-y-4">
        {/* Sticky Compact Page Action Bar */}
        <div className="sticky top-14 z-20 -mx-4 border-b border-transparent bg-[#F6F7F9]/90 px-4 py-2.5 backdrop-blur-md dark:bg-[#09090B]/90 sm:-mx-6 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Left: Title + Today Date + Quick Completion Pill */}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-2xl">
                  Habit Grid
                </h1>
                {(todayProgress.scheduledTotal > 0 || todayProgress.bonusDone > 0) && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                      todayProgress.scheduledDone === todayProgress.scheduledTotal &&
                      (todayProgress.scheduledTotal > 0 || todayProgress.bonusDone > 0)
                        ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        : 'border-[#E5E7EB] bg-white text-zinc-700 dark:border-[#27272A] dark:bg-[#121215] dark:text-zinc-300'
                    }`}
                  >
                    <CheckCircle2
                      className={`h-3.5 w-3.5 ${
                        todayProgress.scheduledDone === todayProgress.scheduledTotal
                          ? 'text-emerald-500'
                          : 'text-zinc-400'
                      }`}
                    />
                    {todayProgress.scheduledTotal > 0 ? (
                      <>
                        {todayProgress.scheduledDone} / {todayProgress.scheduledTotal}{' '}
                        {todayProgress.bonusDone > 0 ? 'scheduled' : 'done today'}
                      </>
                    ) : null}
                    {todayProgress.bonusDone > 0 && (
                      <>
                        {todayProgress.scheduledTotal > 0 && (
                          <span className="mx-0.5 opacity-50">•</span>
                        )}
                        <span className="text-emerald-600 dark:text-emerald-400">
                          +{todayProgress.bonusDone} bonus
                        </span>
                      </>
                    )}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                {formattedToday}
              </p>
            </div>

            {/* Right: View Switcher + Filter + New Habit */}
            {habits.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {/* Segmented View Switcher (high-contrast track & active state) */}
                <div
                  role="tablist"
                  aria-label="Habit visualization mode"
                  className="inline-flex rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800/80"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'heatmap'}
                    onClick={() => setViewMode('heatmap')}
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 text-xs transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      viewMode === 'heatmap'
                        ? 'bg-white font-semibold text-zinc-950 shadow-sm dark:bg-zinc-700 dark:text-white'
                        : 'font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    <span>Heatmap</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'calendar'}
                    onClick={() => setViewMode('calendar')}
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 text-xs transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      viewMode === 'calendar'
                        ? 'bg-white font-semibold text-zinc-950 shadow-sm dark:bg-zinc-700 dark:text-white'
                        : 'font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                    }`}
                  >
                    <CalendarDays className="h-3.5 w-3.5" />
                    <span>Month Calendar</span>
                  </button>
                </div>

                {/* Filter Pill (Active / Archived) */}
                {archivedHabits.length > 0 && (
                  <div className="inline-flex rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800/80">
                    <button
                      type="button"
                      onClick={() => setFilterMode('active')}
                      className={`min-h-[34px] rounded-lg px-2.5 text-xs transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                        filterMode === 'active'
                          ? 'bg-white font-semibold text-zinc-950 shadow-sm dark:bg-zinc-700 dark:text-white'
                          : 'font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                      }`}
                    >
                      Active
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterMode('archived')}
                      className={`min-h-[34px] rounded-lg px-2.5 text-xs tabular-nums transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                        filterMode === 'archived'
                          ? 'bg-white font-semibold text-amber-700 shadow-sm dark:bg-zinc-700 dark:text-amber-300'
                          : 'font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                      }`}
                    >
                      Archived ({archivedHabits.length})
                    </button>
                  </div>
                )}

                {/* Share Overview Icon */}
                <button
                  type="button"
                  onClick={() => {
                    setShareTargetId('all');
                    setShareOpen(true);
                  }}
                  className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-zinc-600 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-zinc-300 hover:text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-[#27272A] dark:bg-[#121215] dark:text-zinc-300 dark:hover:border-zinc-600 dark:hover:text-zinc-100"
                  title="Share Overview PNG Card"
                  aria-label="Share overview card"
                >
                  <Share2 className="h-4 w-4" />
                </button>

                {/* Primary + New Habit Button */}
                <button
                  type="button"
                  onClick={() => {
                    setEditingHabit(null);
                    setFormOpen(true);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-zinc-800 active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                >
                  <Plus className="h-4 w-4" />
                  <span>New Habit</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Sample data active banner */}
        {sampleActive && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:bg-amber-950/25 dark:text-amber-200">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                Previewing 3 sample habits with 45 days of history. Add your own
                anytime or clear samples in one click.
              </span>
            </div>
            <button
              type="button"
              onClick={handleClearSamples}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-amber-500/40 bg-white px-3 py-1 font-semibold text-amber-900 transition hover:bg-amber-100/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:bg-[#18181B] dark:text-amber-200 dark:hover:bg-amber-950/50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Sample Data
            </button>
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="space-y-4">
            <div className="h-56 animate-pulse rounded-2xl border border-[#E5E7EB] bg-white/70 dark:border-[#27272A] dark:bg-[#121215]" />
            <div className="h-56 animate-pulse rounded-2xl border border-[#E5E7EB] bg-white/70 dark:border-[#27272A] dark:bg-[#121215]" />
          </div>
        ) : habits.length === 0 ? (
          <EmptyState
            onCreateFirst={() => {
              setEditingHabit(null);
              setFormOpen(true);
            }}
            onLoadSamples={handleLoadSamples}
            loadingSamples={loadingSamples}
          />
        ) : filterMode === 'archived' ? (
          <div className="space-y-4">
            {archivedHabits.map((habit) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                logs={logs}
                todayStr={todayStr}
                viewMode={viewMode}
                canMoveUp={false}
                canMoveDown={false}
                onMoveUp={() => {}}
                onMoveDown={() => {}}
                onEdit={() => {
                  setEditingHabit(habit);
                  setFormOpen(true);
                }}
                onToggleArchive={() => handleToggleArchive(habit)}
                onDelete={() => setDeletingHabit(habit)}
                onShare={() => {
                  setShareTargetId(habit.id);
                  setShareOpen(true);
                }}
                onCycleDay={(dateStr) => void handleCycleDay(habit.id, dateStr)}
                onSelectDay={(dateStr) => setDayDetail({ habit, dateStr })}
              />
            ))}
          </div>
        ) : activeHabits.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-10 text-center dark:border-[#27272A] dark:bg-[#121215]">
            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              All your habits are archived.
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => setFilterMode('archived')}
                className="min-h-[40px] rounded-xl border border-[#E5E7EB] px-4 py-2 text-xs font-medium text-zinc-700 transition hover:bg-[#F6F7F9] dark:border-[#27272A] dark:text-zinc-300"
              >
                View Archived ({archivedHabits.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingHabit(null);
                  setFormOpen(true);
                }}
                className="min-h-[40px] rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
              >
                + New Habit
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {activeHabits.map((habit, idx) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                logs={logs}
                todayStr={todayStr}
                viewMode={viewMode}
                canMoveUp={idx > 0}
                canMoveDown={idx < activeHabits.length - 1}
                onMoveUp={() => handleMove(habit.id, -1)}
                onMoveDown={() => handleMove(habit.id, 1)}
                onEdit={() => {
                  setEditingHabit(habit);
                  setFormOpen(true);
                }}
                onToggleArchive={() => handleToggleArchive(habit)}
                onDelete={() => setDeletingHabit(habit)}
                onShare={() => {
                  setShareTargetId(habit.id);
                  setShareOpen(true);
                }}
                onCycleDay={(dateStr) => void handleCycleDay(habit.id, dateStr)}
                onSelectDay={(dateStr) => setDayDetail({ habit, dateStr })}
              />
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      <HabitFormModal
        open={formOpen}
        initialHabit={editingHabit}
        onClose={() => {
          setFormOpen(false);
          setEditingHabit(null);
        }}
        onSubmit={handleSaveHabitForm}
      />

      <DayDetailPopover
        open={dayDetail !== null}
        habit={dayDetail?.habit ?? null}
        dateStr={dayDetail?.dateStr ?? null}
        todayStr={todayStr}
        existingLog={existingDayLog}
        onClose={() => setDayDetail(null)}
        onSave={handleSaveDayDetail}
        onClear={handleClearDayDetail}
      />

      <DeleteConfirmModal
        open={deletingHabit !== null}
        habit={deletingHabit}
        onClose={() => setDeletingHabit(null)}
        onConfirm={handleConfirmDelete}
      />

      <ShareCardModal
        open={shareOpen}
        initialTargetId={shareTargetId}
        habits={habits}
        logs={logs}
        onClose={() => setShareOpen(false)}
      />
    </AppShell>
  );
};
