import { useRef, useState, type ChangeEvent } from 'react';
import { Clock, Download, FileSpreadsheet, Upload } from 'lucide-react';
import { formatMonthLabelID, formatShortDateFromMs } from '../utils/format';
import { ConfirmDialog } from './ConfirmDialog';

interface DataActionsProps {
  monthKey: string;
  monthTransactionCount: number;
  totalStoredTransactions: number;
  lastBackupAt: number | null;
  onExportCSV: (monthKey?: string) => void;
  onExportJSON: () => void;
  onImportJSON: (jsonString: string) => { success: boolean; error?: string };
}

export function DataActions({
  monthKey,
  monthTransactionCount,
  totalStoredTransactions,
  lastBackupAt,
  onExportCSV,
  onExportJSON,
  onImportJSON,
}: DataActionsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingJson, setPendingJson] = useState<string | null>(null);
  const [pendingFileName, setPendingFileName] = useState<string>('');
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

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
    <section
      aria-label="Portabilitas dan cadangan data"
      className="pt-1"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-ledger text-base font-bold text-[var(--ink-primary)] sm:text-lg">
            Ekspor & cadangan data
          </h2>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Seluruh data tersimpan lokal di browser ini. Unduh salinan berkala untuk arsip atau pindah perangkat.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => onExportCSV(monthKey)}
          disabled={monthTransactionCount === 0}
          className="hover-lift inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--surface-subtle)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)] disabled:opacity-45"
        >
          <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
          Ekspor CSV ({formatMonthLabelID(monthKey)})
        </button>

        <button
          type="button"
          onClick={() => onExportCSV()}
          disabled={totalStoredTransactions === 0}
          className="hover-lift inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--surface-subtle)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)] disabled:opacity-45"
        >
          <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
          Ekspor CSV (Semua Bulan)
        </button>

        <button
          type="button"
          onClick={onExportJSON}
          disabled={totalStoredTransactions === 0}
          className="hover-lift inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--surface-subtle)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)] disabled:opacity-45"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Backup JSON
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
          className="hover-lift inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--surface-subtle)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)] disabled:opacity-45"
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          {isReadingFile ? 'Membaca file...' : 'Pulihkan JSON'}
        </button>
      </div>

      {lastBackupAt ? (
        <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-[var(--ink-secondary)]">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          Backup terakhir: {formatShortDateFromMs(lastBackupAt)}
        </p>
      ) : totalStoredTransactions >= 5 ? (
        <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#B45309] dark:text-[#FCD34D]">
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
              ? 'mt-3 rounded-lg border border-[#FDA4AF] bg-[#FFE4E6] px-3.5 py-2.5 text-xs font-medium text-[#9F1239] dark:border-[#881337] dark:bg-[#3F121D] dark:text-[#FECDD3]'
              : 'mt-3 rounded-lg border border-[#A7DFC8] bg-[#E6F5EF] px-3.5 py-2.5 text-xs font-medium text-[#045D41] dark:border-[#1B5C47] dark:bg-[#0B2E24] dark:text-[#A7F3D0]'
          }
        >
          {feedback.message}
        </p>
      )}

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
    </section>
  );
}
