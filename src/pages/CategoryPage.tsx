import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, LayoutGrid } from 'lucide-react';
import { AppShell } from '../core/components/AppShell';
import { DATA_CHANGED_EVENT } from '../core/db';
import { getCategoryBySlug, getToolsForCategory } from '../registry/tools';
import { getQuickHabitSummary } from '../tools/habit-grid/storage';

interface CategoryPageProps {
  slug: string;
}

export const CategoryPage: React.FC<CategoryPageProps> = ({ slug }) => {
  const category = getCategoryBySlug(slug);
  const tools = category ? getToolsForCategory(category.id) : [];

  const [habitStats, setHabitStats] = useState<{
    activeHabits: number;
    totalCompletions: number;
    hasData: boolean;
  } | null>(null);

  const loadSummary = useCallback(async () => {
    try {
      const summary = await getQuickHabitSummary();
      setHabitStats(summary);
    } catch {
      setHabitStats(null);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
    const handler = () => {
      void loadSummary();
    };
    window.addEventListener(DATA_CHANGED_EVENT, handler);
    return () => window.removeEventListener(DATA_CHANGED_EVENT, handler);
  }, [loadSummary]);

  if (!category) {
    return (
      <AppShell>
        <div className="py-16 text-center">
          <h1 className="text-xl font-semibold">Category not found</h1>
          <Link
            to="/"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-600 hover:underline dark:text-emerald-400"
          >
            Return home <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      breadcrumbs={[
        { label: 'NoGate', to: '/' },
        { label: category.name },
      ]}
    >
      <div className="space-y-8">
        <header className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-3xl">
            {category.name}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-base">
            {category.description}
          </p>
        </header>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {tools.map((tool) => (
            <Link
              key={tool.id}
              to={tool.path}
              className="group flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-zinc-300 hover:shadow-sm dark:border-[#27272A] dark:bg-[#121215] dark:hover:border-zinc-700 sm:p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5E7EB] bg-[#F6F7F9] text-emerald-600 dark:border-[#27272A] dark:bg-[#18181B] dark:text-emerald-400">
                    <LayoutGrid className="h-5 w-5" />
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {tool.badge}
                  </span>
                </div>

                <h2 className="mt-4 text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                  {tool.name}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {tool.shortDescription}
                </p>

                {tool.id === 'habit-grid' && habitStats?.hasData && (
                  <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-[#E5E7EB] bg-[#F6F7F9] px-3 py-2 text-xs text-zinc-700 tabular-nums dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-300">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      {habitStats.activeHabits} active habit
                      {habitStats.activeHabits === 1 ? '' : 's'}
                    </span>
                    <span className="text-zinc-300 dark:text-zinc-700">•</span>
                    <span>{habitStats.totalCompletions} total check-ins</span>
                  </div>
                )}
              </div>

              <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-900 transition group-hover:translate-x-0.5 dark:text-zinc-100">
                <span>Open {tool.name}</span>
                <ArrowRight className="h-4 w-4 text-emerald-500" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </AppShell>
  );
};
