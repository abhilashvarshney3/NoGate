import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Download,
  EyeOff,
  Footprints,
  HardDrive,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { AppShell } from '../core/components/AppShell';
import { TrustBadge } from '../core/components/TrustBadge';
import { CATEGORIES, getToolsForCategory } from '../registry/tools';

const MANIFESTO_POINTS = [
  {
    icon: Lock,
    title: 'Zero Account Required',
    description:
      'Open the tool and start immediately. No emails, no passwords, no onboarding walls.',
  },
  {
    icon: EyeOff,
    title: 'Zero Ads & Trackers',
    description:
      'No analytics SDKs, no cookies, no ad pixels, and zero external API calls.',
  },
  {
    icon: Download,
    title: '1-Click Data Export',
    description:
      'Your history belongs to you. Export clean JSON backups or CSV spreadsheets anytime.',
  },
  {
    icon: HardDrive,
    title: 'Local Free Forever',
    description:
      'Runs offline in your browser’s IndexedDB. No subscriptions for local-first utilities.',
  },
] as const;

const PREVIEW_GRID: number[][] = [
  [1, 1, 1, 0, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 0, 1, 1],
  [1, 0, 1, 1, 1, 1, 2, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1],
  [2, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1],
  [1, 1, 0, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1],
];

export const HomePage: React.FC = () => {
  return (
    <AppShell>
      <div className="space-y-14 sm:space-y-16">
        {/* Hero */}
        <section className="pt-4 sm:pt-10">
          <TrustBadge className="mb-5 md:hidden" />

          <div className="max-w-2xl">
            <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-5xl sm:leading-[1.1]">
              NoGate — Everyday tools.{' '}
              <span className="text-zinc-500 dark:text-zinc-400">
                Zero login gates.
              </span>
            </h1>
            <p className="mt-4 text-base leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-lg">
              Offline-first personal tools that live in your browser. Zero
              accounts, zero ads, zero tracking, 1-click JSON export.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/everyday/habit-grid"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-800 active:scale-[0.98] dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                <span>Open Habit Grid</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/manifesto"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-zinc-200 bg-white px-5 py-2.5 text-sm font-medium text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800"
              >
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                <span>Read the Manifesto</span>
              </Link>
            </div>
          </div>
        </section>

        {/* 4-Point Manifesto Strip */}
        <section aria-label="Core promises">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {MANIFESTO_POINTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-[#27272A] dark:bg-[#121215]"
                >
                  <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E7EB] bg-[#F6F7F9] text-emerald-600 dark:border-[#27272A] dark:bg-[#18181B] dark:text-emerald-400">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Active Categories (strictly live tools only — no empty placeholders) */}
        {CATEGORIES.map((category) => {
          const tools = getToolsForCategory(category.id);
          if (tools.length === 0) return null;

          return (
            <section key={category.id} className="space-y-4">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                    {category.name}
                  </h2>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    {category.description}
                  </p>
                </div>
                <Link
                  to={category.path}
                  className="hidden shrink-0 items-center gap-1 text-xs font-medium text-zinc-600 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 sm:inline-flex"
                >
                  <span>View category</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {tools.map((tool) => (
                  <Link
                    key={tool.id}
                    to={tool.path}
                    className="group grid grid-cols-1 gap-6 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-zinc-300 hover:shadow-sm dark:border-[#27272A] dark:bg-[#121215] dark:hover:border-zinc-700 md:grid-cols-[1.2fr_1fr] md:items-center sm:p-6"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center gap-2.5">
                        <h3 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                          {tool.name}
                        </h3>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          {tool.badge}
                        </span>
                      </div>

                      <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {tool.description}
                      </p>

                      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                        {tool.highlights.map((point) => (
                          <li key={point} className="inline-flex items-center gap-1.5">
                            <span className="h-1 w-1 rounded-full bg-zinc-400 dark:bg-zinc-600" />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="pt-1">
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-900 transition group-hover:translate-x-0.5 dark:text-zinc-100">
                          <span>Open {tool.name}</span>
                          <ArrowRight className="h-4 w-4 text-emerald-500" />
                        </span>
                      </div>
                    </div>

                    {/* Crisp visual heatmap preview */}
                    <div
                      aria-hidden="true"
                      className="rounded-xl border border-[#E5E7EB] bg-[#F6F7F9] p-4 dark:border-[#27272A] dark:bg-[#09090B]"
                    >
                      <div className="mb-3 flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-2 font-semibold text-zinc-800 dark:text-zinc-200">
                          <span className="flex h-6 w-6 items-center justify-center rounded-md border border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            <Footprints className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                          Morning Walk
                        </span>
                        <span className="font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                          18d streak
                        </span>
                      </div>
                      <div className="grid gap-1">
                        {PREVIEW_GRID.map((row, rIdx) => (
                          <div key={rIdx} className="grid gap-1" style={{ gridTemplateColumns: 'repeat(18, minmax(0, 1fr))' }}>
                            {row.map((cell, cIdx) => (
                              <span
                                key={cIdx}
                                className={`aspect-square w-full rounded-[3px] ${
                                  cell === 1
                                    ? 'bg-emerald-500'
                                    : cell === 2
                                      ? 'rest-tile border border-[#C8CDD5] dark:border-[#45454F]'
                                      : 'bg-[#E6E8EC] dark:bg-[#232329]'
                                }`}
                              />
                            ))}
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 flex items-center justify-between text-[11px] text-zinc-500 tabular-nums dark:text-zinc-500">
                        <span>94% consistency</span>
                        <span>Saved locally</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </AppShell>
  );
};
