import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileJson,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import {
  applyBackupPayload,
  createBackupPayload,
  exportCsvString,
  parseAndValidateBackup,
  triggerFileDownload,
  type BackupPayload,
} from '../backup';
import { getTodayLocal } from '../date';
import { useModalEffects } from '../hooks/useModalEffects';
import { useToast } from './Toast';

interface BackupModalProps {
  open: boolean;
  onClose: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({ open, onClose }) => {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pendingPayload, setPendingPayload] = useState<BackupPayload | null>(null);
  const [busy, setBusy] = useState(false);

  const resetFeedback = () => {
    setError(null);
    setSuccess(null);
  };

  const handleClose = () => {
    resetFeedback();
    setPendingPayload(null);
    onClose();
  };

  useModalEffects(open, handleClose);

  if (!open) return null;

  const handleExportJson = async () => {
    resetFeedback();
    setBusy(true);
    try {
      const payload = await createBackupPayload();
      const json = JSON.stringify(payload, null, 2);
      triggerFileDownload(
        json,
        `nogate-backup-${getTodayLocal()}.json`,
        'application/json'
      );
      const msg = `Exported ${payload.data.habits.length} habit${
        payload.data.habits.length === 1 ? '' : 's'
      } and ${payload.data.habit_logs.length} log${
        payload.data.habit_logs.length === 1 ? '' : 's'
      } as JSON.`;
      setSuccess(msg);
      showToast('JSON backup downloaded');
    } catch {
      setError('Could not read local database to create backup.');
    } finally {
      setBusy(false);
    }
  };

  const handleExportCsv = async () => {
    resetFeedback();
    setBusy(true);
    try {
      const csv = await exportCsvString();
      triggerFileDownload(
        csv,
        `nogate-habits-${getTodayLocal()}.csv`,
        'text/csv;charset=utf-8;'
      );
      setSuccess('Exported habit history as flat CSV.');
      showToast('CSV export downloaded');
    } catch {
      setError('Could not export CSV from local database.');
    } finally {
      setBusy(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    resetFeedback();
    setPendingPayload(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const result = parseAndValidateBackup(text);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setPendingPayload(result.payload);
    } catch {
      setError('Failed to read the selected file.');
    }
  };

  const handleApplyImport = async (mode: 'merge' | 'replace') => {
    if (!pendingPayload) return;
    resetFeedback();
    setBusy(true);
    try {
      const summary = await applyBackupPayload(pendingPayload, mode);
      setPendingPayload(null);
      const msg = `${mode === 'merge' ? 'Merged' : 'Replaced'} data successfully. You now have ${summary.habitsCount} habit${
        summary.habitsCount === 1 ? '' : 's'
      } and ${summary.logsCount} log${summary.logsCount === 1 ? '' : 's'}.`;
      setSuccess(msg);
      showToast(
        mode === 'merge' ? 'Backup merged successfully' : 'Backup restored'
      );
    } catch {
      setError('Database write failed. Existing data was not changed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex animate-backdrop-in items-end justify-center bg-zinc-950/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-lg animate-modal-in flex-col overflow-hidden rounded-t-2xl border border-[#E5E7EB] bg-white shadow-2xl dark:border-[#27272A] dark:bg-[#121215] sm:rounded-2xl">
        {/* Sticky Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#E5E7EB] px-5 py-4 dark:border-[#27272A]">
          <div>
            <h2
              id="backup-modal-title"
              className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100"
            >
              Backup &amp; Restore
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              All exports happen locally in your browser. Zero cloud uploads.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            aria-label="Close backup modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Export section */}
          <div className="space-y-2.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Export Data
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleExportJson}
                className="flex min-h-[54px] items-center gap-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-2.5 text-left transition hover:border-zinc-300 hover:bg-zinc-100/80 active:scale-[0.98] disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-[#27272A] dark:bg-[#18181B] dark:hover:border-zinc-600 dark:hover:bg-[#232329]"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <FileJson className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    Export JSON
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Full versioned backup
                  </div>
                </div>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={handleExportCsv}
                className="flex min-h-[54px] items-center gap-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-2.5 text-left transition hover:border-zinc-300 hover:bg-zinc-100/80 active:scale-[0.98] disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-[#27272A] dark:bg-[#18181B] dark:hover:border-zinc-600 dark:hover:bg-[#232329]"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400">
                  <FileSpreadsheet className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    Export CSV
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Spreadsheet friendly
                  </div>
                </div>
              </button>
            </div>
          </div>

          <div className="border-t border-[#E5E7EB] dark:border-[#27272A]" />

          {/* Import section */}
          <div className="space-y-2.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Restore from JSON Backup
            </h3>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 bg-[#F9FAFB] px-4 py-3 text-sm font-medium text-zinc-700 transition hover:border-zinc-400 hover:bg-zinc-100/80 active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-zinc-700 dark:bg-[#18181B] dark:text-zinc-200 dark:hover:border-zinc-500 dark:hover:bg-[#232329]"
            >
              <Upload className="h-4 w-4" />
              <span>Choose NoGate JSON file</span>
            </button>
            <p className="text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
              Schema &amp; types are strictly validated before touching your data.
              Invalid files never alter existing IndexedDB records.
            </p>
          </div>

          {/* Pending valid import choice */}
          {pendingPayload && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-50/80 p-4 dark:bg-amber-950/25">
              <div className="flex items-start gap-2.5">
                <Download className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    Valid backup ready to restore
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-600 tabular-nums dark:text-zinc-400">
                    Contains {pendingPayload.data.habits.length} habit
                    {pendingPayload.data.habits.length === 1 ? '' : 's'} and{' '}
                    {pendingPayload.data.habit_logs.length} log
                    {pendingPayload.data.habit_logs.length === 1 ? '' : 's'} (schema v
                    {pendingPayload.schemaVersion}).
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleApplyImport('merge')}
                      className="min-h-[40px] rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 active:scale-[0.98] disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
                    >
                      Merge with existing
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleApplyImport('replace')}
                      className="min-h-[40px] rounded-lg border border-rose-500/40 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 active:scale-[0.98] disabled:opacity-50 dark:bg-[#18181B] dark:text-rose-400 dark:hover:bg-rose-950/40"
                    >
                      Replace all data
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setPendingPayload(null)}
                      className="min-h-[40px] rounded-lg px-3 py-2 text-xs font-medium text-zinc-600 transition hover:bg-zinc-200/70 dark:text-zinc-400 dark:hover:bg-zinc-800"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Inline Error */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/30 dark:text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Inline Success */}
          {success && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-50 p-3 text-xs text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}
        </div>

        {/* Subtle Footer */}
        <div className="flex shrink-0 justify-end border-t border-[#E5E7EB] bg-[#F9FAFB]/70 px-5 py-3 dark:border-[#27272A] dark:bg-[#09090B]/60">
          <button
            type="button"
            onClick={handleClose}
            className="min-h-[38px] rounded-xl px-4 py-1.5 text-xs font-medium text-zinc-600 transition hover:bg-zinc-200/70 hover:text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
