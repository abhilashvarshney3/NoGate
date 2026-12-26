import React from 'react';

interface LogoMarkProps {
  className?: string;
}

/**
 * Minimal geometric open-gate "NG" brand mark (inline SVG, zero external assets).
 */
export const LogoMark: React.FC<LogoMarkProps> = ({ className = 'w-7 h-7' }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="128" height="128" rx="28" className="fill-zinc-900 dark:fill-zinc-100" />
      <path
        d="M30 96V44C30 33 38 26 49 26H79C90 26 98 33 98 44V96"
        className="stroke-zinc-50 dark:stroke-zinc-950"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d="M30 48L52 56V90L30 96"
        fill="#10b981"
        fillOpacity="0.28"
        stroke="#10b981"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <circle cx="82" cy="70" r="6" fill="#10b981" />
      <path
        d="M22 96H106"
        className="stroke-zinc-500 dark:stroke-zinc-600"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
};
