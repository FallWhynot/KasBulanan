import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Clock,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import type { PwaUpdaterState } from '../hooks/usePwaUpdater';
import { formatMonthLabelID, formatShortDateFromMs } from '../utils/format';
import { ConfirmDialog } from './ConfirmDialog';

interface DataActionsProps {
  open: boolean;
  onClose: () => void;
  monthKey: string;
  monthTransactionCount: number;
  totalStoredTransactions: number;
  lastBackupAt: number | null;
  updater: PwaUpdaterState;
  onExportCSV: (monthKey?: string) => void;
  onExportJSON: () => void;
  onImportJSON: (jsonString: string) => { success: boolean; error?: string };
}

export function DataActions({
  open,
  onClose,
  monthKey,
  monthTransactionCount,
  totalStoredTransactions,
  lastBackupAt,
  updater,
  onExportCSV,
  onExportJSON,
  onImportJSON,
}: DataActionsProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pointerDownOnBackdropRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingJson, setPendingJson] = useState<string | null>(null);
  const [pendingFileName, setPendingFileName] = useState<string>('');
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      setFeedback(null);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setFeedback(null);
    setIsReadingFile(true);

    const reader = new FileReader();
    reader.onload = () => {
      setIsReadingFile(false);
      const text = typeof reader.result === 'string' ? reader.result : '';
      if (!text.trim()) {
        setFeedback({
          type: 'error',
          message: 'File backup kosong dan tidak dapat dipulihkan.',
        });
        return;
      }
      setPendingFileName(file.name);
      setPendingJson(text);
    };
    reader.onerror = () => {
      setIsReadingFile(false);
      setFeedback({
        type: 'error',
        message: 'Gagal membaca file backup dari perangkat Anda.',
      });
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleConfirmRestore = () => {
    if (!pendingJson) return;
    const result = onImportJSON(pendingJson);
    setPendingJson(null);
    setPendingFileName('');
    if (result.success) {
      setFeedback({
        type: 'success',
        message: 'Data berhasil dipulihkan dari file backup JSON.',
      });
    } else {
      setFeedback({
        type: 'error',
        message: result.error ?? 'Gagal memulihkan file backup JSON.',
      });
    }
  };

  return (
    <>
      <dialog
        ref={dialogRef}
        {...({ closedby: 'any' } as Record<string, string>)}
        onClose={(e) => {
          if (e.target !== e.currentTarget) return;
          onClose();
        }}
        onPointerDown={(e) => {
          pointerDownOnBackdropRef.current = e.target === e.currentTarget;
        }}
        onPointerUp={(e) => {
          if (pointerDownOnBackdropRef.current && e.target === e.currentTarget) {
            onClose();
          }
          pointerDownOnBackdropRef.current = false;
        }}
        aria-labelledby="data-actions-title"
        className="dialog-bottom-sheet mb-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-3xl rounded-b-none border border-[var(--border-ledger)] bg-[var(--surface-card)] p-0 pb-[env(safe-area-inset-bottom)] text-[var(--ink-primary)] shadow-2xl sm:m-auto sm:w-[min(92vw,460px)] sm:rounded-3xl sm:pb-0"
      >
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2
                id="data-actions-title"
                className="font-ledger text-base font-bold text-[var(--ink-primary)] sm:text-lg"
              >
                Ekspor &amp; cadangan data
              </h2>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                Seluruh data tersimpan lokal di browser ini. Unduh salinan berkala untuk arsip atau pindah perangkat.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pengaturan data"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-2.5">
            <button
              type="button"
              onClick={() => onExportCSV(monthKey)}
              disabled={monthTransactionCount === 0}
              className="hover-lift inline-flex min-h-[46px] w-full items-center gap-2.5 rounded-2xl bg-[var(--surface-subtle)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)] disabled:opacity-45"
            >
              <FileSpreadsheet className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Ekspor CSV ({formatMonthLabelID(monthKey)})</span>
            </button>

            <button
              type="button"
              onClick={() => onExportCSV()}
              disabled={totalStoredTransactions === 0}
              className="hover-lift inline-flex min-h-[46px] w-full items-center gap-2.5 rounded-2xl bg-[var(--surface-subtle)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)] disabled:opacity-45"
            >
              <FileSpreadsheet className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Ekspor CSV (Semua Bulan)</span>
            </button>

            <button
              type="button"
              onClick={onExportJSON}
              disabled={totalStoredTransactions === 0}
              className="hover-lift inline-flex min-h-[46px] w-full items-center gap-2.5 rounded-2xl bg-[var(--surface-subtle)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)] disabled:opacity-45"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Backup JSON</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              aria-label="Pilih file backup JSON untuk dipulihkan"
              className="sr-only"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isReadingFile}
              className="hover-lift inline-flex min-h-[46px] w-full items-center gap-2.5 rounded-2xl bg-[var(--surface-subtle)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)] disabled:opacity-45"
            >
              <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{isReadingFile ? 'Membaca file...' : 'Pulihkan JSON'}</span>
            </button>
          </div>

          {lastBackupAt ? (
            <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-[var(--ink-secondary)]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Backup terakhir: {formatShortDateFromMs(lastBackupAt)}
            </p>
          ) : totalStoredTransactions >= 5 ? (
            <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#B45309] dark:text-[#FCD34D]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Belum pernah backup JSON. Disarankan mengunduh salinan secara berkala.
            </p>
          ) : null}

          {feedback && (
            <p
              role={feedback.type === 'error' ? 'alert' : 'status'}
              aria-live="polite"
              className={
                feedback.type === 'error'
                  ? 'mt-3 rounded-xl border border-[#FDA4AF] bg-[#FFE4E6] px-3.5 py-2.5 text-xs font-medium text-[#9F1239] dark:border-[#881337] dark:bg-[#3F121D] dark:text-[#FECDD3]'
                  : 'mt-3 rounded-xl border border-[#A7DFC8] bg-[#E6F5EF] px-3.5 py-2.5 text-xs font-medium text-[#045D41] dark:border-[#1B5C47] dark:bg-[#0B2E24] dark:text-[#A7F3D0]'
              }
            >
              {feedback.message}
            </p>
          )}

          {/* In-App PWA Auto-Updater */}
          <div className="mt-5 border-t border-[var(--border-ledger)]/70 pt-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-[var(--ink-primary)]">
                  Pembaruan aplikasi
                </p>
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  KasBulanan v{updater.appVersion}
                  {updater.needRefresh && ' · Versi baru siap dipasang'}
                  {!updater.needRefresh &&
                    updater.checkStatus === 'up-to-date' &&
                    ' · Sudah versi terbaru'}
                  {!updater.needRefresh &&
                    updater.checkStatus === 'offline' &&
                    ' · Sedang offline'}
                </p>
              </div>

              {updater.needRefresh ? (
                <button
                  type="button"
                  onClick={() => void updater.applyUpdate()}
                  disabled={updater.isUpdating}
                  className="hover-lift inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-4 text-xs font-bold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${updater.isUpdating ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  {updater.isUpdating ? 'Memperbarui...' : 'Perbarui Sekarang'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void updater.checkForUpdate()}
                  disabled={updater.checkStatus === 'checking'}
                  className="hover-lift inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-[var(--surface-subtle)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)] disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${
                      updater.checkStatus === 'checking' ? 'animate-spin' : ''
                    }`}
                    aria-hidden="true"
                  />
                  {updater.checkStatus === 'checking'
                    ? 'Memeriksa...'
                    : 'Periksa Pembaruan'}
                </button>
              )}
            </div>
            <p className="mt-2 text-[11px] text-[var(--ink-secondary)]">
              Aplikasi memeriksa pembaruan otomatis setiap kali dibuka kembali saat terhubung internet.
            </p>
          </div>
        </div>
      </dialog>

      <ConfirmDialog
        open={pendingJson !== null}
        title="Timpa data dengan file backup?"
        description={`Memulihkan file "${pendingFileName}" akan mengganti seluruh transaksi dan anggaran yang tersimpan saat ini di browser. Pastikan Anda sudah membuat backup jika diperlukan.`}
        confirmLabel="Ya, Pulihkan Data"
        cancelLabel="Batal"
        tone="primary"
        onConfirm={handleConfirmRestore}
        onCancel={() => {
          setPendingJson(null);
          setPendingFileName('');
        }}
      />
    </>
  );
}
