import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Database, Download, ShieldCheck, Smartphone } from 'lucide-react';
import { AppShell } from '../core/components/AppShell';

export const ManifestoPage: React.FC = () => {
  return (
    <AppShell
      breadcrumbs={[
        { label: 'NoGate', to: '/' },
        { label: 'Manifesto' },
      ]}
    >
      <article className="mx-auto max-w-2xl space-y-10 py-2 sm:py-6">
        <header className="space-y-3 border-b border-[#E5E7EB] pb-8 dark:border-[#27272A]">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Trust &amp; Privacy Manifesto
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-4xl">
            Your everyday tools shouldn&apos;t demand an account.
          </h1>
          <p className="text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
            Simple personal trackers have turned into sign-up funnels, notification
            machines, and recurring subscriptions. NoGate exists to be the calm
            alternative.
          </p>
        </header>

        <section className="space-y-4">
          <div className="flex items-center gap-2.5">
            <Database className="h-5 w-5 text-emerald-500" />
            <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              1. Why your data stays in IndexedDB
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Every habit, daily check-in, rest day, and note you create in NoGate
            is written straight into your browser&apos;s built-in{' '}
            <code className="rounded bg-zinc-200/70 px-1.5 py-0.5 text-xs text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
              IndexedDB
            </code>{' '}
            storage engine. There is no backend database, no authentication cookie,
            and no silent telemetry. Even when your device is in airplane mode,
            every screen loads instantly and saves cleanly.
          </p>
          <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            We don&apos;t even load external web fonts or CDN scripts — your UI uses
            your operating system&apos;s crisp native font stack so offline mode is
            truly 100% self-contained.
          </p>
        </section>

        <section className="space-y-4">
          <div className="flex items-center gap-2.5">
            <Download className="h-5 w-5 text-sky-500" />
            <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              2. How 1-click JSON backup &amp; CSV export work
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Local-first only works when you control your exits. From the{' '}
            <strong>Backup</strong> button in the header you can download a single,
            human-readable versioned JSON file containing your entire history, or a
            flat CSV spreadsheet ready for Excel, Numbers, or Notion.
          </p>
          <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            When you restore a backup on a new browser or phone, NoGate strictly
            validates the file schema and types before touching your database. If a
            file is malformed or incomplete, you get a clear inline error and your
            existing local data is never modified or wiped.
          </p>
        </section>

        <section className="space-y-4">
          <div className="flex items-center gap-2.5">
            <Smartphone className="h-5 w-5 text-amber-500" />
            <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              3. Keeping local data safe on iPhone &amp; Safari
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Mobile Safari can occasionally evict website storage if a site isn&apos;t
            visited for a week in a regular tab. Adding NoGate to your Home Screen
            (Share → Add to Home Screen) promotes it to a standalone Progressive
            Web App with persistent storage and full offline reloading.
          </p>
        </section>

        <section className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-[#27272A] dark:bg-[#121215]">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-emerald-500" />
            <h2 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              4. Our honest future promise
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Local, offline use of NoGate tools will remain{' '}
            <strong className="text-zinc-900 dark:text-zinc-100">
              free forever
            </strong>{' '}
            with no feature locks, no nag modals, and no ads. If we ever offer an
            optional paid tier in the future, it will only be for end-to-end
            encrypted multi-device cloud sync — because running sync servers costs
            money, and only people who actively want cloud servers should ever pay
            for them.
          </p>
        </section>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            to="/everyday/habit-grid"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <span>Open Habit Grid</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center rounded-xl px-4 py-2 text-sm font-medium text-zinc-600 transition hover:bg-zinc-200/60 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            Back to Home
          </Link>
        </div>
      </article>
    </AppShell>
  );
};
