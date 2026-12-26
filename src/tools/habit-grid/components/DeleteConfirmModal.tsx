import React from 'react';
import { Trash2, X } from 'lucide-react';
import { useModalEffects } from '../../../core/hooks/useModalEffects';
import type { Habit } from '../types';

interface DeleteConfirmModalProps {
  open: boolean;
  habit: Habit | null;
  onClose: () => void;
  onConfirm: (habitId: string) => void;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  open,
  habit,
  onClose,
  onConfirm,
}) => {
  useModalEffects(open, onClose);

  if (!open || !habit) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex animate-backdrop-in items-end justify-center bg-zinc-950/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm animate-modal-in overflow-hidden rounded-t-2xl border border-[#E5E7EB] bg-white shadow-2xl dark:border-[#27272A] dark:bg-[#121215] sm:rounded-2xl">
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <Trash2 className="h-5 w-5" />
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              aria-label="Close delete confirmation"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <h2
            id="delete-modal-title"
            className="mt-3.5 text-base font-semibold text-zinc-900 dark:text-zinc-100"
          >
            Delete &ldquo;{habit.name}&rdquo;?
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            This permanently removes the habit and all of its local check-in logs
            from this browser. Consider archiving instead if you just want to pause it.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#E5E7EB] bg-[#F9FAFB]/70 px-5 py-3.5 dark:border-[#27272A] dark:bg-[#09090B]/60">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-xl px-4 py-2 text-xs font-medium text-zinc-600 transition hover:bg-zinc-200/70 hover:text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm(habit.id);
              onClose();
            }}
            className="min-h-[40px] rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          >
            Delete Habit
          </button>
        </div>
      </div>
    </div>
  );
};
