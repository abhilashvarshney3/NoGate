import React, { useEffect, useState } from 'react';
import { X, Info } from 'lucide-react';

const DISMISS_KEY = 'nogate-ios-banner-dismissed';

function isIosSafariNotStandalone(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }

  const ua = navigator.userAgent;
  const isIosDevice =
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  if (!isIosDevice) return false;

  // Exclude non-Safari iOS browsers that handle storage differently (best effort)
  const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|OPiOS|EdgiOS/i.test(ua);
  if (!isSafari) return false;

  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

  return !isStandalone;
}

export const IosPwaBanner: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(DISMISS_KEY) === '1') return;
    } catch {
      // Ignore storage failures
    }
    if (isIosSafariNotStandalone()) {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const handleDismiss = () => {
    setVisible(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage failures
    }
  };

  return (
    <div className="border-b border-emerald-500/20 bg-emerald-50/80 dark:bg-emerald-950/30">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2 text-xs text-emerald-900 dark:text-emerald-200 sm:px-6">
        <div className="flex items-center gap-2">
          <Info className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <p className="leading-snug">
            On iPhone? Tap <span className="font-semibold">Share</span> →{' '}
            <span className="font-semibold">Add to Home Screen</span> so Safari
            never clears your local streaks.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-emerald-700 transition hover:bg-emerald-500/15 dark:text-emerald-300"
          aria-label="Dismiss tip"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
