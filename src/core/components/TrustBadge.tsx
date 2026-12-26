import React from 'react';

interface TrustBadgeProps {
  compact?: boolean;
  className?: string;
}

export const TrustBadge: React.FC<TrustBadgeProps> = ({
  compact = false,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 ${className}`}
      title="All data stays strictly inside your browser's IndexedDB. Zero external network requests."
    >
      <span className="trust-dot h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.65)]" />
      <span className="whitespace-nowrap">
        {compact ? 'Local Only' : 'Local Only • 0 bytes sent to cloud'}
      </span>
    </span>
  );
};
