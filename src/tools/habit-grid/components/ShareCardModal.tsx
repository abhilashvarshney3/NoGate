import React, { useEffect, useRef, useState } from 'react';
import { Download, Moon, Sun, X } from 'lucide-react';
import { useToast } from '../../../core/components/Toast';
import { getTodayLocal } from '../../../core/date';
import { useModalEffects } from '../../../core/hooks/useModalEffects';
import { useTheme } from '../../../core/theme';
import {
  renderShareCard,
  type ShareCardLayout,
  type ShareCardTheme,
} from '../shareCardCanvas';
import type { Habit, HabitLog } from '../types';

interface ShareCardModalProps {
  open: boolean;
  initialTargetId?: string;
  habits: Habit[];
  logs: HabitLog[];
  onClose: () => void;
}

export const ShareCardModal: React.FC<ShareCardModalProps> = ({
  open,
  initialTargetId = 'all',
  habits,
  logs,
  onClose,
}) => {
  const { theme: appTheme } = useTheme();
  const { showToast } = useToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [targetId, setTargetId] = useState<string>(initialTargetId);
  const [layout, setLayout] = useState<ShareCardLayout>('landscape');
  const [cardTheme, setCardTheme] = useState<ShareCardTheme>(appTheme);

  useModalEffects(open, onClose);

  useEffect(() => {
    if (open) {
      setTargetId(initialTargetId);
      setCardTheme(appTheme);
    }
  }, [open, initialTargetId, appTheme]);

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    renderShareCard(canvasRef.current, {
      targetId,
      layout,
      theme: cardTheme,
      habits,
      logs,
      todayStr: getTodayLocal(),
    });
  }, [open, targetId, layout, cardTheme, habits, logs]);

  if (!open) return null;

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const selectedHabit =
      targetId !== 'all' ? habits.find((h) => h.id === targetId) : undefined;
    const slug = selectedHabit
      ? selectedHabit.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
      : 'overview';
    const filename = `nogate-habit-${slug}-${layout}-${getTodayLocal()}.png`;

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('PNG streak card downloaded');
    }, 'image/png');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex animate-backdrop-in items-end justify-center bg-zinc-950/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-card-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl animate-modal-in flex-col overflow-hidden rounded-t-2xl border border-[#E5E7EB] bg-white shadow-2xl dark:border-[#27272A] dark:bg-[#121215] sm:rounded-2xl">
        {/* Sticky Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#E5E7EB] px-5 py-4 dark:border-[#27272A]">
          <div>
            <h2
              id="share-card-title"
              className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100"
            >
              Share Streak Card (PNG)
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Rendered natively in your browser at 2× Retina resolution. Zero uploads.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            aria-label="Close share card modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="share-target-select"
                className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
              >
                Card content
              </label>
              <select
                id="share-target-select"
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-zinc-900 transition focus:border-zinc-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100"
              >
                <option value="all">All Habits Overview</option>
                {habits.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Format
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800/80">
                <button
                  type="button"
                  onClick={() => setLayout('landscape')}
                  className={`min-h-[32px] rounded-lg text-xs transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    layout === 'landscape'
                      ? 'bg-white font-semibold text-zinc-950 shadow-sm dark:bg-zinc-700 dark:text-white'
                      : 'font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  16:9
                </button>
                <button
                  type="button"
                  onClick={() => setLayout('square')}
                  className={`min-h-[32px] rounded-lg text-xs transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    layout === 'square'
                      ? 'bg-white font-semibold text-zinc-950 shadow-sm dark:bg-zinc-700 dark:text-white'
                      : 'font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  1:1 Square
                </button>
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Style
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800/80">
                <button
                  type="button"
                  onClick={() => setCardTheme('dark')}
                  className={`inline-flex min-h-[32px] items-center justify-center gap-1 rounded-lg text-xs transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    cardTheme === 'dark'
                      ? 'bg-white font-semibold text-zinc-950 shadow-sm dark:bg-zinc-700 dark:text-white'
                      : 'font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  Dark
                </button>
                <button
                  type="button"
                  onClick={() => setCardTheme('light')}
                  className={`inline-flex min-h-[32px] items-center justify-center gap-1 rounded-lg text-xs transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    cardTheme === 'light'
                      ? 'bg-white font-semibold text-zinc-950 shadow-sm dark:bg-zinc-700 dark:text-white'
                      : 'font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  Light
                </button>
              </div>
            </div>
          </div>

          {/* Live High-DPI Canvas Preview */}
          <div className="flex items-center justify-center overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#F6F7F9] p-3 dark:border-[#27272A] dark:bg-[#09090B]">
            <canvas
              ref={canvasRef}
              className={`h-auto rounded-lg shadow-sm ${
                layout === 'landscape'
                  ? 'max-h-[400px] w-full'
                  : 'max-h-[420px] w-auto max-w-full'
              }`}
            />
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] bg-[#F9FAFB]/70 px-5 py-3.5 dark:border-[#27272A] dark:bg-[#09090B]/60">
          <span className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
            Output: {layout === 'landscape' ? '2400 × 1350 px' : '2160 × 2160 px'} PNG
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-xl px-4 py-2 text-xs font-medium text-zinc-600 transition hover:bg-zinc-200/70 dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-zinc-900 px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-zinc-800 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              <Download className="h-4 w-4" />
              <span>Download PNG</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
