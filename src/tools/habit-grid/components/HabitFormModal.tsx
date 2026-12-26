import React, { useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { useModalEffects } from '../../../core/hooks/useModalEffects';
import { HABIT_ICONS, resolveHabitIconId } from '../icons';
import {
  COLOR_MAP,
  HABIT_CATEGORIES,
  HABIT_COLORS,
  WEEKDAY_LABELS_MON_FIRST,
  type Habit,
  type HabitCategory,
  type HabitColor,
  type ScheduleType,
} from '../types';

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

interface HabitFormModalProps {
  open: boolean;
  initialHabit?: Habit | null;
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    emoji: string;
    color: HabitColor;
    category: HabitCategory;
    schedule: ScheduleType;
  }) => void;
}

export const HabitFormModal: React.FC<HabitFormModalProps> = ({
  open,
  initialHabit,
  onClose,
  onSubmit,
}) => {
  const nameInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [iconId, setIconId] = useState<string>('target');
  const [color, setColor] = useState<HabitColor>('emerald');
  const [category, setCategory] = useState<HabitCategory>('Health');
  const [scheduleMode, setScheduleMode] = useState<
    'daily' | 'specific_days' | 'weekly_target'
  >('daily');
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [weeklyTarget, setWeeklyTarget] = useState<number>(3);
  const [error, setError] = useState<string | null>(null);

  useModalEffects(open, onClose);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialHabit) {
      setName(initialHabit.name);
      setIconId(resolveHabitIconId(initialHabit.emoji));
      setColor(initialHabit.color);
      setCategory(initialHabit.category);
      if (initialHabit.schedule.type === 'daily') {
        setScheduleMode('daily');
      } else if (initialHabit.schedule.type === 'specific_days') {
        setScheduleMode('specific_days');
        setSelectedDays(initialHabit.schedule.days);
      } else {
        setScheduleMode('weekly_target');
        setWeeklyTarget(initialHabit.schedule.target);
      }
    } else {
      setName('');
      setIconId('target');
      setColor('emerald');
      setCategory('Health');
      setScheduleMode('daily');
      setSelectedDays([1, 2, 3, 4, 5]);
      setWeeklyTarget(3);
    }

    const raf = window.requestAnimationFrame(() => {
      nameInputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [open, initialHabit]);

  if (!open) return null;

  const activePalette = COLOR_MAP[color];

  const toggleDay = (day: number) => {
    setSelectedDays((prev) => {
      if (prev.includes(day)) {
        if (prev.length === 1) return prev;
        return prev.filter((d) => d !== day);
      }
      return [...prev, day];
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a habit name.');
      nameInputRef.current?.focus();
      return;
    }

    let schedule: ScheduleType;
    if (scheduleMode === 'daily') {
      schedule = { type: 'daily' };
    } else if (scheduleMode === 'specific_days') {
      if (selectedDays.length === 0) {
        setError('Pick at least one day of the week.');
        return;
      }
      schedule = { type: 'specific_days', days: selectedDays };
    } else {
      schedule = {
        type: 'weekly_target',
        target: Math.min(7, Math.max(1, weeklyTarget)),
      };
    }

    onSubmit({ name: trimmed, emoji: iconId, color, category, schedule });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex animate-backdrop-in items-end justify-center bg-zinc-950/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[90vh] w-full max-w-md animate-modal-in flex-col overflow-hidden rounded-t-2xl border border-[#E5E7EB] bg-white shadow-2xl dark:border-[#27272A] dark:bg-[#121215] sm:rounded-2xl"
      >
        {/* Sticky Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#E5E7EB] px-5 py-4 dark:border-[#27272A]">
          <h2
            id="habit-form-title"
            className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100"
          >
            {initialHabit ? 'Edit Habit' : 'New Habit'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            aria-label="Close form"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {/* Habit Name */}
          <div>
            <label
              htmlFor="habit-name-input"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Habit name <span className="text-rose-500">*</span>
            </label>
            <input
              ref={nameInputRef}
              id="habit-name-input"
              type="text"
              maxLength={60}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. Morning Walk, Read 20 Pages"
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 transition focus:border-zinc-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900/10 dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500 dark:focus:ring-zinc-100/10"
            />
            {error && (
              <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}
          </div>

          {/* Icon Picker (28 crisp Lucide icons — 6 cols mobile, 7 cols desktop) */}
          <div>
            <span className="mb-2 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Icon
            </span>
            <div className="grid grid-cols-6 gap-2 sm:grid-cols-7">
              {HABIT_ICONS.map(({ id, label, Icon }) => {
                const active = iconId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setIconId(id)}
                    title={label}
                    aria-label={label}
                    aria-pressed={active}
                    style={
                      active
                        ? {
                            backgroundColor: hexToRgba(activePalette.hex, 0.14),
                            borderColor: activePalette.hex,
                          }
                        : undefined
                    }
                    className={`mx-auto flex h-10 w-10 items-center justify-center rounded-xl border transition duration-150 active:scale-[0.94] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      active
                        ? activePalette.text
                        : 'border-[#E5E7EB] bg-[#F9FAFB] text-zinc-500 hover:border-zinc-300 hover:bg-zinc-100 hover:text-zinc-900 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:bg-[#232329] dark:hover:text-zinc-100'
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accent Color Picker (uniform 32x32 circles, zero layout shift) */}
          <div>
            <span className="mb-2 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Accent color
            </span>
            <div className="flex flex-wrap items-center justify-between gap-2 py-0.5">
              {HABIT_COLORS.map((c) => {
                const active = color === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setColor(c.id)}
                    title={c.label}
                    aria-label={c.label}
                    aria-pressed={active}
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${c.bg} transition duration-150 active:scale-[0.92] focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 dark:focus-visible:ring-zinc-100 dark:focus-visible:ring-offset-[#121215] ${
                      active
                        ? `ring-2 ${c.ringSolid} ring-offset-2 ring-offset-white dark:ring-offset-[#121215]`
                        : 'opacity-85 hover:opacity-100'
                    }`}
                  >
                    {active && <Check className="h-4 w-4 stroke-[3] text-white" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category Chips (uniform pill height) */}
          <div>
            <span className="mb-2 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Category
            </span>
            <div className="flex flex-wrap gap-2">
              {HABIT_CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`inline-flex h-9 items-center rounded-lg border px-3 text-xs font-medium transition active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      active
                        ? 'border-zinc-900 bg-zinc-900 font-semibold text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                        : 'border-[#E5E7EB] bg-[#F9FAFB] text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-300 dark:hover:border-zinc-600 dark:hover:text-zinc-100'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Schedule Segmented Control */}
          <div className="space-y-3">
            <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Schedule
            </span>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800/80">
              {(
                [
                  { id: 'daily', label: 'Every Day' },
                  { id: 'specific_days', label: 'Specific Days' },
                  { id: 'weekly_target', label: 'X / Week' },
                ] as const
              ).map((tab) => {
                const active = scheduleMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setScheduleMode(tab.id)}
                    className={`min-h-[36px] rounded-lg px-2 py-1.5 text-xs transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      active
                        ? 'bg-white font-semibold text-zinc-950 shadow-sm dark:bg-zinc-700 dark:text-white'
                        : 'font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {scheduleMode === 'specific_days' && (
              <div className="grid grid-cols-7 gap-1.5">
                {WEEKDAY_LABELS_MON_FIRST.map((item) => {
                  const active = selectedDays.includes(item.day);
                  return (
                    <button
                      key={item.day}
                      type="button"
                      onClick={() => toggleDay(item.day)}
                      className={`flex min-h-[42px] items-center justify-center rounded-xl border text-xs font-semibold transition active:scale-[0.95] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                        active
                          ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                          : 'border-[#E5E7EB] bg-[#F9FAFB] text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-zinc-200'
                      }`}
                      aria-label={item.label}
                      aria-pressed={active}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}

            {scheduleMode === 'weekly_target' && (
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 dark:border-[#27272A] dark:bg-[#09090B]">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="text-zinc-600 dark:text-zinc-400">
                    Target per week (Mon–Sun)
                  </span>
                  <span className="font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                    {weeklyTarget}× / week
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {[1, 2, 3, 4, 5, 6, 7].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setWeeklyTarget(num)}
                      className={`min-h-[40px] rounded-lg border text-xs font-semibold tabular-nums transition active:scale-[0.95] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                        weeklyTarget === num
                          ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                          : 'border-[#E5E7EB] bg-white text-zinc-700 hover:border-zinc-300 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-300'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[#E5E7EB] bg-[#F9FAFB]/70 px-5 py-3.5 dark:border-[#27272A] dark:bg-[#09090B]/60">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-xl px-4 py-2 text-xs font-medium text-zinc-600 transition hover:bg-zinc-200/70 hover:text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[40px] rounded-xl bg-zinc-900 px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-zinc-800 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            {initialHabit ? 'Save Changes' : 'Create Habit'}
          </button>
        </div>
      </form>
    </div>
  );
};
