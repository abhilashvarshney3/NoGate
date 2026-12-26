import React from 'react';
import { LayoutGrid, Plus, Sparkles } from 'lucide-react';

interface EmptyStateProps {
  onCreateFirst: () => void;
  onLoadSamples: () => void;
  loadingSamples?: boolean;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  onCreateFirst,
  onLoadSamples,
  loadingSamples = false,
}) => {
  return (
    <div className="mx-auto max-w-xl animate-fade-in rounded-2xl border border-[#E5E7EB] bg-white px-6 py-12 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-[#27272A] dark:bg-[#121215] sm:px-10 sm:py-14">
      <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#E5E7EB] bg-[#F6F7F9] text-emerald-600 dark:border-[#27272A] dark:bg-[#18181B] dark:text-emerald-400">
        <LayoutGrid className="h-6 w-6" />
      </div>

      <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
        Your grid is ready
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        No signup, no wizard, no cloud sync required. Create your first habit or
        preview a realistic 45-day heatmap instantly.
      </p>

      <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={onCreateFirst}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          <Plus className="h-4 w-4" />
          <span>Create First Habit</span>
        </button>

        <button
          type="button"
          disabled={loadingSamples}
          onClick={onLoadSamples}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-5 py-2.5 text-sm font-medium text-zinc-800 transition hover:border-zinc-300 hover:bg-[#F6F7F9] active:scale-[0.98] disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-200 dark:hover:border-zinc-600 dark:hover:bg-[#232329]"
        >
          <Sparkles className="h-4 w-4 text-emerald-500" />
          <span>{loadingSamples ? 'Loading...' : 'Load 3 Sample Habits'}</span>
        </button>
      </div>

      {/* Subtle mini preview tiles */}
      <div
        aria-hidden="true"
        className="mx-auto mt-10 flex max-w-xs items-center justify-center gap-1.5"
      >
        {[1, 1, 0, 1, 1, 2, 1, 1, 1, 1, 0, 1, 1, 1].map((state, i) => (
          <span
            key={i}
            className={`h-3 w-3 rounded-[3px] ${
              state === 1
                ? 'bg-emerald-500/85'
                : state === 2
                  ? 'rest-tile border border-[#C8CDD5] dark:border-[#45454F]'
                  : 'bg-[#E6E8EC] dark:bg-[#232329]'
            }`}
          />
        ))}
      </div>
    </div>
  );
};
