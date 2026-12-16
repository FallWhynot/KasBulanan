import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Calendar, Plus, RotateCcw, X } from 'lucide-react';
import { CATEGORY_META, EXPENSE_CATEGORIES } from '../constants/categories';
import type { ExpenseCategory, Transaction } from '../types/expense';
import {
  formatDateID,
  formatPlainNumberID,
  getCurrentMonthKey,
  getTodayISO,
  parseIDRDigits,
} from '../utils/format';
import { CalendarPicker } from './CalendarPicker';

const QUICK_AMOUNTS = [
  { label: '+10rb', value: 10_000 },
  { label: '+25rb', value: 25_000 },
  { label: '+50rb', value: 50_000 },
  { label: '+100rb', value: 100_000 },
  { label: '+500rb', value: 500_000 },
] as const;

export interface TransactionFormValues {
  amount: number;
  category: ExpenseCategory;
  date: string;
  note: string;
}

interface TransactionFormProps {
  mode: 'panel' | 'modal';
  open?: boolean;
  activeMonthKey: string;
  editingTransaction?: Transaction | null;
  focusTrigger?: number;
  recentNotes?: string[];
  onSubmit: (values: TransactionFormValues) => void;
  onClose?: () => void;
}

function triggerLightHaptic(): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(8);
  }
}

function getDefaultDateForMonth(monthKey: string): string {
  if (monthKey === getCurrentMonthKey()) {
    return getTodayISO();
  }
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) return getTodayISO();
  const year = Number(match[1]);
  const month = Number(match[2]);
  const todayDay = new Date().getDate();
  const maxDay = new Date(year, month, 0).getDate();
  const clampedDay = Math.min(todayDay, maxDay);
  return `${year}-${String(month).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

export function TransactionForm({
  mode,
  open = false,
  activeMonthKey,
  editingTransaction = null,
  focusTrigger = 0,
  recentNotes = [],
  onSubmit,
  onClose,
}: TransactionFormProps) {
  const isEditing = Boolean(editingTransaction);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const amountInputRef = useRef<HTMLInputElement>(null);

  const formId = useId();
  const titleId = `${formId}-title`;
  const amountId = `${formId}-amount`;
  const amountErrId = `${formId}-amount-err`;
  const dateId = `${formId}-date`;
  const dateErrId = `${formId}-date-err`;
  const noteId = `${formId}-note`;

  const [amountText, setAmountText] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Makan & Minum');
  const [date, setDate] = useState(() => getDefaultDateForMonth(activeMonthKey));
  const [note, setNote] = useState('');
  const [amountError, setAmountError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [isDateCalendarOpen, setIsDateCalendarOpen] = useState(false);

  // Keep panel default date synced when user switches active month (if untouched).
  useEffect(() => {
    if (mode === 'panel' && !isEditing) {
      setDate(getDefaultDateForMonth(activeMonthKey));
    }
  }, [activeMonthKey, mode, isEditing]);

  useEffect(() => {
    if (mode === 'panel' && focusTrigger > 0) {
      amountInputRef.current?.focus();
    }
  }, [mode, focusTrigger]);

  useEffect(() => {
    if (editingTransaction) {
      setAmountText(formatPlainNumberID(editingTransaction.amount));
      setCategory(editingTransaction.category);
      setDate(editingTransaction.date);
      setNote(editingTransaction.note);
      setAmountError(null);
      setDateError(null);
    } else if (mode === 'modal' && open) {
      setAmountText('');
      setCategory('Makan & Minum');
      setDate(getDefaultDateForMonth(activeMonthKey));
      setNote('');
      setAmountError(null);
      setDateError(null);
    }
  }, [editingTransaction, mode, open, activeMonthKey]);

  useEffect(() => {
    if (mode !== 'modal') return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      amountInputRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [mode, open]);

  // Light-dismiss fallback for browsers without native closedby="any" support.
  useEffect(() => {
    if (mode !== 'modal') return;
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, [mode]);

  const currentNumericAmount = parseIDRDigits(amountText);

  const handleQuickAddAmount = (delta: number) => {
    const next = currentNumericAmount + delta;
    setAmountText(formatPlainNumberID(next));
    if (amountError) setAmountError(null);
    triggerLightHaptic();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseIDRDigits(amountText);
    let hasError = false;

    if (parsedAmount <= 0) {
      setAmountError('Nominal pengeluaran harus lebih dari Rp 0.');
      hasError = true;
    } else {
      setAmountError(null);
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setDateError('Pilih tanggal transaksi yang valid.');
      hasError = true;
    } else {
      setDateError(null);
    }

    if (hasError) {
      if (parsedAmount <= 0) {
        amountInputRef.current?.focus();
      }
      return;
    }

    onSubmit({
      amount: parsedAmount,
      category,
      date,
      note: note.trim(),
    });
    triggerLightHaptic();

    if (mode === 'panel') {
      setAmountText('');
      setNote('');
      setDate(getDefaultDateForMonth(activeMonthKey));
      amountInputRef.current?.focus();
    } else {
      onClose?.();
    }
  };

  const formBody = (
    <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
      {/* Centered Large Nominal Display + Accumulative Chips */}
      <div className="relative rounded-2xl border border-[var(--border-ledger)] bg-[var(--surface-subtle)]/75 p-3.5 text-center">
        <div className="flex items-center justify-between">
          <span className="w-14" aria-hidden="true" />
          <label
            htmlFor={amountId}
            className="text-xs font-semibold text-[var(--ink-secondary)]"
          >
            Masukkan nominal (IDR)
          </label>
          <div className="flex w-14 justify-end">
            {currentNumericAmount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setAmountText('');
                  amountInputRef.current?.focus();
                }}
                aria-label="Reset nominal ke 0"
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-card)] hover:text-[var(--ink-primary)]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="mt-1.5 flex items-baseline justify-center gap-1.5">
          <span
            aria-hidden="true"
            className="text-lg font-bold text-[var(--ink-secondary)]"
          >
            Rp
          </span>
          <input
            ref={amountInputRef}
            id={amountId}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={amountText}
            onChange={(e) => {
              const digits = parseIDRDigits(e.target.value);
              setAmountText(digits > 0 ? formatPlainNumberID(digits) : '');
              if (amountError) setAmountError(null);
            }}
            placeholder="0"
            aria-invalid={Boolean(amountError)}
            aria-describedby={amountError ? amountErrId : undefined}
            className="min-h-[48px] w-full max-w-[230px] rounded-xl bg-transparent text-center text-3xl font-bold tracking-tight text-[var(--ink-primary)] tabular-nums placeholder:text-[var(--ink-secondary)]/50"
          />
        </div>

        <div
          className="mt-3 flex flex-wrap justify-center gap-1.5"
          role="group"
          aria-label="Tambah nominal cepat"
        >
          {QUICK_AMOUNTS.map((chip) => (
            <button
              key={chip.value}
              type="button"
              onClick={() => handleQuickAddAmount(chip.value)}
              className="hover-lift min-h-[36px] rounded-full border border-[var(--border-ledger)] bg-[var(--surface-card)] px-3 text-xs font-semibold text-[var(--ink-primary)] tabular-nums hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)]"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {amountError && (
        <p
          id={amountErrId}
          role="alert"
          className="text-xs font-semibold text-[#BE123C] dark:text-[#FDA4AF]"
        >
          {amountError}
        </p>
      )}

      {/* Tappable Category Chips */}
      <div>
        <span className="block text-xs font-semibold text-[var(--ink-secondary)]">
          Kategori pengeluaran
        </span>
        <div
          role="group"
          aria-label="Pilih kategori pengeluaran"
          className="mt-2 flex flex-wrap gap-1.5"
        >
          {EXPENSE_CATEGORIES.map((cat) => {
            const meta = CATEGORY_META[cat];
            const Icon = meta.icon;
            const isSelected = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                aria-pressed={isSelected}
                className={
                  isSelected
                    ? 'hover-lift inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[var(--accent-primary)] bg-[var(--accent-primary)] px-2.5 text-xs font-semibold text-white'
                    : 'hover-lift inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[var(--border-ledger)] bg-[var(--surface-page)] px-2.5 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-primary)]/50 hover:bg-[var(--surface-subtle)]'
                }
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {meta.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Date & Optional Note */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <div>
          <span
            id={dateId}
            className="block text-xs font-semibold text-[var(--ink-secondary)]"
          >
            Tanggal
          </span>
          <button
            type="button"
            aria-labelledby={dateId}
            aria-describedby={dateError ? dateErrId : undefined}
            onClick={() => setIsDateCalendarOpen(true)}
            className="mt-1.5 flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-ledger)] bg-[var(--surface-page)] px-3 text-left text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-subtle)]"
          >
            <span className="truncate tabular-nums">
              {formatDateID(date).replace(/^[^,]+,\s*/, '')}
            </span>
            <Calendar
              className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]"
              aria-hidden="true"
            />
          </button>
          {dateError && (
            <p
              id={dateErrId}
              role="alert"
              className="mt-1 text-xs font-semibold text-[#BE123C] dark:text-[#FDA4AF]"
            >
              {dateError}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={noteId}
            className="block text-xs font-semibold text-[var(--ink-secondary)]"
          >
            Catatan (opsional)
          </label>
          <input
            id={noteId}
            type="text"
            maxLength={120}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Kopi, bensin, listrik..."
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-ledger)] bg-[var(--surface-page)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/70"
          />
          {recentNotes.length > 0 && (
            <div
              className="mt-2 flex flex-wrap gap-1.5"
              role="group"
              aria-label="Saran catatan terbaru"
            >
              {recentNotes.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => {
                    setNote(suggestion);
                    triggerLightHaptic();
                  }}
                  className="min-h-[28px] max-w-[140px] truncate rounded-full bg-[var(--surface-subtle)] px-2.5 text-[11px] font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)]"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
        {mode === 'modal' && (
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] rounded-xl border border-[var(--border-ledger)] bg-[var(--surface-subtle)] px-4 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--border-ledger)]/60"
          >
            Batal
          </button>
        )}
        <button
          type="submit"
          className={`hover-lift inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] ${
            mode === 'panel' ? 'w-full' : 'flex-1 sm:flex-initial'
          }`}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {isEditing ? 'Simpan Perubahan' : 'Simpan Pengeluaran'}
        </button>
      </div>
    </form>
  );

  const dateCalendarModal = (
    <CalendarPicker
      open={isDateCalendarOpen}
      mode="date"
      value={date}
      onSelect={(nextDate) => {
        setDate(nextDate);
        if (dateError) setDateError(null);
      }}
      onClose={() => setIsDateCalendarOpen(false)}
    />
  );

  if (mode === 'panel') {
    return (
      <>
        <section aria-labelledby={titleId}>
          <div className="mb-4 flex items-baseline justify-between gap-2">
            <h2
              id={titleId}
              className="font-ledger text-[17px] font-bold text-[var(--ink-primary)] sm:text-[19px]"
            >
              Catat pengeluaran cepat
            </h2>
          </div>
          {formBody}
        </section>
        {dateCalendarModal}
      </>
    );
  }

  return (
    <>
      <dialog
        ref={dialogRef}
        {...({ closedby: 'any' } as Record<string, string>)}
        aria-labelledby={titleId}
        onClose={(e) => {
          if (e.target !== e.currentTarget) return;
          onClose?.();
        }}
        className="dialog-bottom-sheet mb-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-3xl rounded-b-none border border-[var(--border-ledger)] bg-[var(--surface-card)] p-0 pb-[env(safe-area-inset-bottom)] text-[var(--ink-primary)] shadow-xl sm:m-auto sm:max-h-[90dvh] sm:w-[min(94vw,470px)] sm:rounded-3xl sm:pb-0"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-ledger)] px-5 py-4">
          <h2
            id={titleId}
            className="font-ledger text-lg font-bold text-[var(--ink-primary)]"
          >
            {isEditing ? 'Ubah transaksi' : 'Catat pengeluaran'}
          </h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Tutup dialog"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="p-5">{formBody}</div>
      </dialog>
      {dateCalendarModal}
    </>
  );
}
