import React, { useEffect, useState } from 'react';
import { Check, Eraser, Minus, X } from 'lucide-react';
import { formatDisplayDate } from '../../../core/date';
import { useModalEffects } from '../../../core/hooks/useModalEffects';
import { HabitIconBadge } from '../icons';
import { COLOR_MAP, type Habit, type HabitLog, type HabitStatus } from '../types';

interface DayDetailPopoverProps {
  open: boolean;
  habit: Habit | null;
  dateStr: string | null;
  todayStr: string;
  existingLog?: HabitLog;
  onClose: () => void;
  onSave: (habitId: string, dateStr: string, status: HabitStatus, note: string) => void;
  onClear: (habitId: string, dateStr: string) => void;
}

export const DayDetailPopover: React.FC<DayDetailPopoverProps> = ({
  open,
  habit,
  dateStr,
  todayStr,
  existingLog,
  onClose,
  onSave,
  onClear,
}) => {
  const [note, setNote] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<HabitStatus | 'empty'>('done');

  useModalEffects(open, onClose);

  useEffect(() => {
    if (open) {
      setNote(existingLog?.note ?? '');
      setSelectedStatus(existingLog?.status ?? 'empty');
    }
  }, [open, existingLog, dateStr]);

  if (!open || !habit || !dateStr) return null;

  const color = COLOR_MAP[habit.color];
  const isToday = dateStr === todayStr;

  const handleQuickStatus = (next: HabitStatus) => {
    setSelectedStatus(next);
    onSave(habit.id, dateStr, next, note);
    onClose();
  };

  const handleSaveNoteOnly = (e: React.FormEvent) => {
    e.preventDefault();
    const targetStatus: HabitStatus =
      selectedStatus === 'empty' ? 'done' : selectedStatus;
    onSave(habit.id, dateStr, targetStatus, note);
    onClose();
  };

  const handleClear = () => {
    onClear(habit.id, dateStr);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex animate-backdrop-in items-end justify-center bg-zinc-950/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="day-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSaveNoteOnly}
        className="flex max-h-[90vh] w-full max-w-sm animate-modal-in flex-col overflow-hidden rounded-t-2xl border border-[#E5E7EB] bg-white shadow-2xl dark:border-[#27272A] dark:bg-[#121215] sm:rounded-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#E5E7EB] px-5 py-3.5 dark:border-[#27272A]">
          <div className="flex min-w-0 items-center gap-2.5">
            <HabitIconBadge value={habit.emoji} color={habit.color} size="sm" />
            <div className="min-w-0">
              <h2
                id="day-detail-title"
                className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100"
              >
                {habit.name}
              </h2>
              <p className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                {formatDisplayDate(dateStr, {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
                {isToday && (
                  <span className="ml-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                    Today
                  </span>
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            aria-label="Close day detail"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 overflow-y-auto p-5">
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleQuickStatus('done')}
              className={`flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl border text-xs font-semibold transition active:scale-[0.96] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                selectedStatus === 'done'
                  ? `${color.bg} border-transparent text-white shadow-sm`
                  : 'border-[#E5E7EB] bg-[#F9FAFB] text-zinc-700 hover:border-zinc-300 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-300 dark:hover:border-zinc-600'
              }`}
            >
              <Check className="h-4 w-4 stroke-[2.5]" />
              <span>Done</span>
            </button>

            <button
              type="button"
              onClick={() => handleQuickStatus('rest')}
              className={`flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl border text-xs font-semibold transition active:scale-[0.96] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                selectedStatus === 'rest'
                  ? 'rest-tile border-zinc-400 text-zinc-900 dark:border-zinc-500 dark:text-zinc-100'
                  : 'border-[#E5E7EB] bg-[#F9FAFB] text-zinc-700 hover:border-zinc-300 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-300 dark:hover:border-zinc-600'
              }`}
            >
              <Minus className="h-4 w-4 stroke-[2.5]" />
              <span>Rest / Skip</span>
            </button>

            <button
              type="button"
              onClick={handleClear}
              className="flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] text-xs font-semibold text-zinc-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 active:scale-[0.96] focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-400 dark:hover:border-rose-800 dark:hover:bg-rose-950/30 dark:hover:text-rose-400"
            >
              <Eraser className="h-4 w-4" />
              <span>Clear</span>
            </button>
          </div>

          <p className="text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
            Rest / Skip days protect your streak guilt-free without inflating your
            completion count.
          </p>

          <div>
            <label
              htmlFor="daily-note-input"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Daily note <span className="text-zinc-400">(optional)</span>
            </label>
            <input
              id="daily-note-input"
              type="text"
              maxLength={140}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. 5k morning run, felt energized"
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 transition focus:border-zinc-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900/10 dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500 dark:focus:ring-zinc-100/10"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[#E5E7EB] bg-[#F9FAFB]/70 px-5 py-3.5 dark:border-[#27272A] dark:bg-[#09090B]/60">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-xl px-4 py-2 text-xs font-medium text-zinc-600 transition hover:bg-zinc-200/70 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[40px] rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-zinc-800 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            {selectedStatus === 'empty' ? 'Mark Done & Save' : 'Save Note'}
          </button>
        </div>
      </form>
    </div>
  );
};
