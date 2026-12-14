import { useState, type FormEvent } from 'react';
import { CheckCircle2, Plus, Repeat, Trash2, X } from 'lucide-react';
import { CATEGORY_META, EXPENSE_CATEGORIES } from '../constants/categories';
import type { RecurringTemplate } from '../hooks/useRecurringTemplates';
import type { ExpenseCategory } from '../types/expense';
import {
  formatIDRMasked,
  formatMonthLabelID,
  formatPlainNumberID,
  getMaxDayOfMonth,
  parseIDRDigits,
} from '../utils/format';

interface RecurringSectionProps {
  monthKey: string;
  templates: RecurringTemplate[];
  isPrivacyMode: boolean;
  onAddTemplate: (input: {
    amount: number;
    category: ExpenseCategory;
    note: string;
    dayOfMonth: number;
  }) => void;
  onDeleteTemplate: (id: string) => void;
  onApplyTemplates: (templatesToApply: RecurringTemplate[]) => void;
}

export function RecurringSection({
  monthKey,
  templates,
  isPrivacyMode,
  onAddTemplate,
  onDeleteTemplate,
  onApplyTemplates,
}: RecurringSectionProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [amountInput, setAmountInput] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Tagihan & Utilitas');
  const [note, setNote] = useState('');
  const [dayOfMonth, setDayOfMonth] = useState('1');
  const [error, setError] = useState<string | null>(null);

  const pendingTemplates = templates.filter(
    (t) => !t.appliedMonthKeys.includes(monthKey)
  );
  const maxDay = getMaxDayOfMonth(monthKey);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numeric = parseIDRDigits(amountInput);
    if (numeric <= 0) {
      setError('Masukkan nominal tagihan rutin lebih dari Rp 0.');
      return;
    }
    const cleanNote = note.trim();
    if (!cleanNote) {
      setError('Isi nama tagihan rutin (misal: Kos, Wi-Fi, Listrik).');
      return;
    }
    const parsedDay = Math.min(28, Math.max(1, Number.parseInt(dayOfMonth, 10) || 1));
    onAddTemplate({
      amount: numeric,
      category,
      note: cleanNote,
      dayOfMonth: parsedDay,
    });
    setAmountInput('');
    setNote('');
    setDayOfMonth('1');
    setError(null);
    setIsAdding(false);
  };

  return (
    <section
      id="rutin"
      aria-label="Template tagihan rutin bulanan"
      className="scroll-mt-20 pb-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-ledger flex items-center gap-2 text-[17px] font-bold text-[var(--ink-primary)] sm:text-[19px]">
            <Repeat className="h-4 w-4 text-[var(--accent-ink)]" aria-hidden="true" />
            Tagihan rutin bulanan
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)] sm:text-[13px]">
            Simpan pengeluaran tetap sekali saja, lalu terapkan ke {formatMonthLabelID(monthKey)} dengan 1 ketuk.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {pendingTemplates.length > 0 && (
            <button
              type="button"
              onClick={() => onApplyTemplates(pendingTemplates)}
              className="hover-lift inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-4 text-xs font-bold text-white hover:bg-[var(--accent-hover)]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Terapkan {pendingTemplates.length} ke Bulan Ini
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setIsAdding((prev) => !prev);
              setError(null);
            }}
            aria-expanded={isAdding}
            className="hover-lift inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--surface-subtle)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)]"
          >
            {isAdding ? (
              <>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Tutup
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Tambah Rutin
              </>
            )}
          </button>
        </div>
      </div>

      {isAdding && (
        <form
          onSubmit={handleSubmit}
          className="mt-4 space-y-3 rounded-2xl border border-[var(--border-ledger)] bg-[var(--surface-card)]/70 p-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <label
                htmlFor="rec-note"
                className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Nama tagihan
              </label>
              <input
                id="rec-note"
                type="text"
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  setError(null);
                }}
                placeholder="Contoh: Wi-Fi, Kos, Listrik"
                className="min-h-[44px] w-full rounded-xl border border-[var(--border-ledger)] bg-[var(--surface-page)] px-3 text-sm text-[var(--ink-primary)]"
              />
            </div>

            <div className="sm:col-span-4">
              <label
                htmlFor="rec-amount"
                className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Nominal (Rp)
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[var(--ink-secondary)]">
                  Rp
                </span>
                <input
                  id="rec-amount"
                  type="text"
                  inputMode="numeric"
                  value={amountInput}
                  onChange={(e) => {
                    const digits = parseIDRDigits(e.target.value);
                    setAmountInput(digits > 0 ? formatPlainNumberID(digits) : '');
                    setError(null);
                  }}
                  placeholder="350.000"
                  className="min-h-[44px] w-full rounded-xl border border-[var(--border-ledger)] bg-[var(--surface-page)] pl-9 pr-3 text-sm font-bold text-[var(--ink-primary)] tabular-nums"
                />
              </div>
            </div>

            <div className="sm:col-span-3">
              <label
                htmlFor="rec-day"
                className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Tanggal (1-28)
              </label>
              <input
                id="rec-day"
                type="number"
                min={1}
                max={28}
                value={dayOfMonth}
                onChange={(e) => setDayOfMonth(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[var(--border-ledger)] bg-[var(--surface-page)] px-3 text-sm font-semibold text-[var(--ink-primary)] tabular-nums"
              />
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[var(--ink-secondary)]">
              Kategori
            </span>
            <div className="flex flex-wrap gap-1.5">
              {EXPENSE_CATEGORIES.map((cat) => {
                const isSelected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    aria-pressed={isSelected}
                    className={
                      isSelected
                        ? 'min-h-[34px] rounded-full bg-[var(--accent-primary)] px-3 text-xs font-bold text-white'
                        : 'min-h-[34px] rounded-full bg-[var(--surface-subtle)] px-3 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)]'
                    }
                  >
                    {CATEGORY_META[cat].shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-[#BE123C] dark:text-[#FDA4AF]">
              {error}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              className="hover-lift min-h-[42px] rounded-full bg-[var(--accent-primary)] px-5 text-xs font-bold text-white hover:bg-[var(--accent-hover)]"
            >
              Simpan Template
            </button>
          </div>
        </form>
      )}

      {templates.length > 0 && (
        <ul className="mt-4 divide-y divide-[var(--border-ledger)]/60">
          {templates.map((item) => {
            const meta = CATEGORY_META[item.category];
            const Icon = meta.icon;
            const isApplied = item.appliedMonthKeys.includes(monthKey);
            const effectiveDay = Math.min(item.dayOfMonth, maxDay);

            return (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.iconTileClass}`}
                    aria-hidden="true"
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
                      {item.note}
                    </p>
                    <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[var(--ink-secondary)]">
                      <span>{meta.shortLabel} · Tgl {effectiveDay}</span>
                      {isApplied && (
                        <span className="inline-flex items-center whitespace-nowrap rounded-full bg-[#E6F5EF] px-2 py-0.5 text-[10px] font-semibold text-[#045D41] dark:bg-[#0B2E24] dark:text-[#6EE7B7]">
                          Sudah masuk
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="text-sm font-bold text-[var(--ink-primary)] tabular-nums">
                    {formatIDRMasked(item.amount, isPrivacyMode)}
                  </span>
                  {!isApplied && (
                    <button
                      type="button"
                      onClick={() => onApplyTemplates([item])}
                      aria-label={`Terapkan ${item.note} ke bulan ini`}
                      className="inline-flex h-9 items-center rounded-full bg-[var(--surface-subtle)] px-3 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-soft)]"
                    >
                      Pakai
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteTemplate(item.id)}
                    aria-label={`Hapus template ${item.note}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[#FFE4E6] hover:text-[#9F1239] dark:hover:bg-[#3F121D] dark:hover:text-[#FECDD3]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
