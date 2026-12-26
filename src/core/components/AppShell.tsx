import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Database, Moon, Sun } from 'lucide-react';
import { useTheme } from '../theme';
import { FEEDBACK_URL } from '../config';
import { LogoMark } from './LogoMark';
import { TrustBadge } from './TrustBadge';
import { IosPwaBanner } from './IosPwaBanner';
import { BackupModal } from './BackupModal';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface AppShellProps {
  children: React.ReactNode;
  breadcrumbs?: BreadcrumbItem[];
}

export const AppShell: React.FC<AppShellProps> = ({
  children,
  breadcrumbs,
}) => {
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const [backupOpen, setBackupOpen] = useState(false);

  const isHabitGrid = location.pathname.startsWith('/everyday/habit-grid');
  const isManifesto = location.pathname.startsWith('/manifesto');

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F7F9] text-zinc-900 dark:bg-[#09090B] dark:text-zinc-100">
      <IosPwaBanner />

      <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-[#F6F7F9]/90 backdrop-blur-md dark:border-[#27272A] dark:bg-[#09090B]/90">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-4 sm:px-6">
          {/* Brand + primary nav */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-5">
            <Link
              to="/"
              className="flex shrink-0 items-center gap-1.5 rounded-lg py-1 pr-0.5 transition hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:gap-2 sm:pr-1"
              aria-label="NoGate Home"
            >
              <LogoMark className="h-7 w-7" />
              <span className="text-[15px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                NoGate
              </span>
            </Link>

            <nav aria-label="Primary" className="flex items-center gap-0.5 sm:gap-1">
              <Link
                to="/everyday/habit-grid"
                className={`whitespace-nowrap rounded-lg px-2 py-1.5 text-[12px] font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:px-2.5 sm:text-[13px] ${
                  isHabitGrid
                    ? 'bg-white text-zinc-900 shadow-[0_1px_2px_rgba(15,23,42,0.06)] ring-1 ring-[#E5E7EB] dark:bg-[#18181B] dark:text-zinc-100 dark:ring-[#27272A]'
                    : 'text-zinc-600 hover:bg-zinc-200/50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-100'
                }`}
              >
                Habit Grid
              </Link>
              <Link
                to="/manifesto"
                className={`whitespace-nowrap rounded-lg px-2 py-1.5 text-[12px] font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:px-2.5 sm:text-[13px] ${
                  isManifesto
                    ? 'bg-white text-zinc-900 shadow-[0_1px_2px_rgba(15,23,42,0.06)] ring-1 ring-[#E5E7EB] dark:bg-[#18181B] dark:text-zinc-100 dark:ring-[#27272A]'
                    : 'text-zinc-600 hover:bg-zinc-200/50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-100'
                }`}
              >
                Manifesto
              </Link>
            </nav>
          </div>

          {/* Right actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <TrustBadge className="hidden md:inline-flex" />

            <button
              type="button"
              onClick={() => setBackupOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-zinc-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-zinc-300 hover:bg-zinc-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-[#27272A] dark:bg-[#121215] dark:text-zinc-300 dark:hover:border-zinc-600 dark:hover:bg-[#18181B]"
              title="Backup & Restore (JSON / CSV)"
              aria-label="Backup and Restore"
            >
              <Database className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Backup</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-zinc-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-zinc-300 hover:bg-zinc-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-[#27272A] dark:bg-[#121215] dark:text-zinc-300 dark:hover:border-zinc-600 dark:hover:bg-[#18181B]"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Optional Breadcrumbs */}
      {breadcrumbs && breadcrumbs.length > 0 && (
        <div className="border-b border-[#E5E7EB]/70 bg-white/60 dark:border-[#27272A]/70 dark:bg-[#0C0C0F]">
          <nav
            aria-label="Breadcrumb"
            className="mx-auto flex max-w-5xl items-center gap-1.5 overflow-x-auto px-4 py-2 text-xs text-zinc-500 scrollbar-none dark:text-zinc-400 sm:px-6"
          >
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <React.Fragment key={crumb.label + idx}>
                  {idx > 0 && (
                    <ChevronRight className="h-3 w-3 shrink-0 text-zinc-400 dark:text-zinc-600" />
                  )}
                  {crumb.to && !isLast ? (
                    <Link
                      to={crumb.to}
                      className="whitespace-nowrap transition hover:text-zinc-900 focus:outline-none focus-visible:underline dark:hover:text-zinc-100"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="whitespace-nowrap font-medium text-zinc-900 dark:text-zinc-200">
                      {crumb.label}
                    </span>
                  )}
                </React.Fragment>
              );
            })}
          </nav>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 sm:px-6 sm:py-7">
        {children}
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[#E5E7EB] bg-[#F6F7F9] dark:border-[#27272A] dark:bg-[#09090B]">
        <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-3 px-4 py-6 sm:flex-row sm:items-center sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <TrustBadge />
            <span className="text-xs text-zinc-500 dark:text-zinc-500">
              NoGate • Local-first personal tools
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-zinc-500 dark:text-zinc-400">
            <Link
              to="/everyday"
              className="transition hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              Everyday Admin
            </Link>
            <Link
              to="/manifesto"
              className="transition hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              Privacy Manifesto
            </Link>
            <button
              type="button"
              onClick={() => setBackupOpen(true)}
              className="transition hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              Export Data
            </button>
            <a
              href={FEEDBACK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="transition hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              Roadmap &amp; Feedback
            </a>
          </div>
        </div>
      </footer>

      <BackupModal open={backupOpen} onClose={() => setBackupOpen(false)} />
    </div>
  );
};
