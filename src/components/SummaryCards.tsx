import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
  type TouchEvent,
} from 'react';
import {
  BarChart3,
  Check,
  Copy,
  Pencil,
  Plus,
  Repeat,
  Target,
  X,
} from 'lucide-react';
import type { MonthlySummary } from '../types/expense';
import {
  formatIDRMasked,
  formatPlainNumberID,
  getRemainingDaysForMonth,
  parseIDRDigits,
} from '../utils/format';

type BudgetStatus = 'unset' | 'safe' | 'warning' | 'over';

function getBudgetStatus(summary: MonthlySummary): BudgetStatus {
  if (summary.budgetLimit === null || summary.budgetLimit <= 0) return 'unset';
  if (summary.usagePercentage >= 100) return 'over';
  if (summary.usagePercentage >= 75) return 'warning';
  return 'safe';
}

function getStatusMeta(status: BudgetStatus) {
  return {
    unset: {
      label: 'Belum diatur',
      heroBadgeClass: 'bg-white/15 text-white border-white/25',
      cardBadgeClass: 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)]',
      barClass: 'bg-[var(--accent-primary)]',
    },
    safe: {
      label: 'Aman',
      heroBadgeClass: 'bg-[#064E3B]/90 text-[#A7F3D0] border-[#34D399]/40',
      cardBadgeClass:
        'bg-[#E6F5EF] text-[#045D41] dark:bg-[#0B2E24] dark:text-[#A7F3D0]',
      barClass: 'bg-emerald-600 dark:bg-emerald-500',
    },
    warning: {
      label: 'Waspada',
      heroBadgeClass: 'bg-[#78350F]/90 text-[#FDE68A] border-[#FBBF24]/45',
      cardBadgeClass:
        'bg-[#FEF3C7] text-[#92400E] dark:bg-[#451A03] dark:text-[#FDE68A]',
      barClass: 'bg-amber-500 dark:bg-amber-400',
    },
    over: {
      label: 'Melebihi Batas',
      heroBadgeClass: 'bg-[#881337]/90 text-[#FECDD3] border-[#FB7185]/45',
      cardBadgeClass:
        'bg-[#FFE4E6] text-[#9F1239] dark:bg-[#3F121D] dark:text-[#FECDD3]',
      barClass: 'bg-rose-600 dark:bg-rose-500',
    },
  }[status];
}

interface SummaryHeroProps {
  summary: MonthlySummary;
  slideClass?: string;
  isPrivacyMode: boolean;
  headerSlot: ReactNode;
  monthSelectorSlot: ReactNode;
  onQuickAdd: () => void;
  onEditBudget: () => void;
  onJumpStatistik: () => void;
  onJumpRutin: () => void;
  onPrevMonth?: () => void;
  onNextMonth?: () => void;
}

export function SummaryHero({
  summary,
  slideClass = '',
  isPrivacyMode,
  headerSlot,
  monthSelectorSlot,
  onQuickAdd,
  onEditBudget,
  onJumpStatistik,
  onJumpRutin,
  onPrevMonth,
  onNextMonth,
}: SummaryHeroProps) {
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const statusMeta = getStatusMeta(getBudgetStatus(summary));

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    swipeStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    const touch = e.changedTouches[0];
    if (!start || !touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    if (dx < 0) {
      onNextMonth?.();
    } else {
      onPrevMonth?.();
    }
  };

  return (
    <div
      id="beranda"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="hero-wallet-surface relative w-full overflow-hidden rounded-b-[32px] pt-[env(safe-area-inset-top)] text-white shadow-md"
    >
      {/* Top Brand + Utility Controls */}
      <header className="border-b border-white/12">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:gap-3 sm:px-6 sm:py-3.5">
          {headerSlot}
        </div>
      </header>

      {/* Embedded Month Selector + Nominal + Metrics + Dock */}
      <div className="mx-auto max-w-6xl px-4 pb-6 pt-4 sm:px-6 sm:pb-8 sm:pt-5">
        <div className="mb-5">{monthSelectorSlot}</div>

        <div
          key={`hero-${summary.monthKey}`}
          className={`grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-end lg:gap-8 ${slideClass}`}
        >
          <div className="lg:col-span-7 xl:col-span-8">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-white/80 sm:text-sm">
                  Total pengeluaran
                </p>
                <p className="mt-1.5 text-3xl font-bold tracking-tight text-white tabular-nums sm:text-[44px] sm:leading-none">
                  {formatIDRMasked(summary.totalSpent, isPrivacyMode)}
                </p>
              </div>

              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${statusMeta.heroBadgeClass}`}
              >
                {statusMeta.label}
                {summary.budgetLimit !== null && (
                  <span className="ml-1.5 tabular-nums">
                    ({summary.usagePercentage.toFixed(1)}%)
                  </span>
                )}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:max-w-md">
              <div className="rounded-2xl border border-white/20 bg-white/12 px-3.5 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-md">
                <span className="block text-[11px] font-medium text-white/85">
                  Rata-rata per hari
                </span>
                <span className="mt-0.5 block text-sm font-bold text-white tabular-nums sm:text-base">
                  {formatIDRMasked(summary.dailyAverage, isPrivacyMode)}
                </span>
              </div>

              <div className="rounded-2xl border border-white/20 bg-white/12 px-3.5 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-md">
                <span className="block text-[11px] font-medium text-white/85">
                  Jumlah transaksi
                </span>
                <span className="mt-0.5 block text-sm font-bold text-white tabular-nums sm:text-base">
                  {summary.transactionCount} transaksi
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 xl:col-span-4">
            <div className="rounded-2xl border border-white/20 bg-white/12 p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.24)] backdrop-blur-md">
              <div className="grid grid-cols-4 gap-1 sm:gap-2">
                <button
                  type="button"
                  onClick={onQuickAdd}
                  className="hover-lift group flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-center text-white hover:bg-white/18"
                >
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white transition-transform duration-200 group-hover:scale-110">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-semibold text-white sm:text-xs">
                    Catat
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onEditBudget}
                  className="hover-lift group flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-center text-white hover:bg-white/18"
                >
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white transition-transform duration-200 group-hover:scale-110">
                    <Target className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-semibold text-white sm:text-xs">
                    Anggaran
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onJumpStatistik}
                  className="hover-lift group flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-center text-white hover:bg-white/18"
                >
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white transition-transform duration-200 group-hover:scale-110">
                    <BarChart3 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="whitespace-nowrap text-[11px] font-semibold text-white sm:text-xs">
                    Statistik
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onJumpRutin}
                  className="hover-lift group flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-center text-white hover:bg-white/18"
                >
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white transition-transform duration-200 group-hover:scale-110">
                    <Repeat className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="whitespace-nowrap text-[11px] font-semibold text-white sm:text-xs">
                    Rutin
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface SummaryCardsProps {
  summary: MonthlySummary;
  previousMonthBudget: number | null;
  isPrivacyMode: boolean;
  editTrigger?: number;
  onSaveBudget: (monthKey: string, limit: number) => void;
}

export function SummaryCards({
  summary,
  previousMonthBudget,
  isPrivacyMode,
  editTrigger = 0,
  onSaveBudget,
}: SummaryCardsProps) {
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState('');
  const [budgetError, setBudgetError] = useState<string | null>(null);
  const budgetInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setIsEditingBudget(false);
    setBudgetError(null);
  }, [summary.monthKey]);

  const startEditBudget = () => {
    setBudgetDraft(
      summary.budgetLimit ? formatPlainNumberID(summary.budgetLimit) : ''
    );
    setBudgetError(null);
    setIsEditingBudget(true);
    window.setTimeout(() => budgetInputRef.current?.focus(), 0);
  };

  useEffect(() => {
    if (editTrigger > 0) {
      startEditBudget();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editTrigger]);

  const statusMeta = getStatusMeta(getBudgetStatus(summary));

  const handleSubmitBudget = (e: FormEvent) => {
    e.preventDefault();
    const numeric = parseIDRDigits(budgetDraft);
    if (budgetDraft.trim() !== '' && numeric <= 0) {
      setBudgetError('Masukkan nominal anggaran yang valid.');
      return;
    }
    onSaveBudget(summary.monthKey, numeric);
    setIsEditingBudget(false);
    setBudgetError(null);
  };

  const clampedBarPercent = Math.min(100, Math.max(0, summary.usagePercentage));
  const remainingDays = getRemainingDaysForMonth(summary.monthKey);
  const safeDailyBudget =
    remainingDays !== null &&
    summary.remainingBudget !== null &&
    summary.remainingBudget > 0
      ? Math.floor(summary.remainingBudget / remainingDays)
      : null;

  const topCategory = summary.byCategory[0] ?? null;
  const hasDailyInsight = safeDailyBudget !== null && remainingDays !== null;
  const hasAnyInsight = hasDailyInsight || topCategory !== null;

  return (
    <section
      id="anggaran"
      aria-label="Batas anggaran bulanan"
      className="glass-surface scroll-mt-20 rounded-[28px] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-ink)]"
            aria-hidden="true"
          >
            <Target className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-ledger text-xs font-semibold text-[var(--ink-secondary)] sm:text-[13px]">
                Batas anggaran bulanan
              </h2>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.cardBadgeClass}`}
              >
                {statusMeta.label}
              </span>
            </div>
            <p className="mt-0.5 text-lg font-bold text-[var(--ink-primary)] tabular-nums sm:text-xl">
              {summary.budgetLimit !== null
                ? formatIDRMasked(summary.budgetLimit, isPrivacyMode)
                : 'Belum diatur'}
            </p>
          </div>
        </div>

        {!isEditingBudget && (
          <div className="flex flex-wrap items-center gap-2">
            {summary.budgetLimit === null && previousMonthBudget !== null && (
              <button
                type="button"
                onClick={() => onSaveBudget(summary.monthKey, previousMonthBudget)}
                className="hover-lift inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3.5 text-xs font-semibold text-[var(--accent-ink)] hover:opacity-90"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Salin bulan lalu ({formatIDRMasked(previousMonthBudget, isPrivacyMode)})
              </button>
            )}

            <button
              type="button"
              onClick={startEditBudget}
              aria-label="Ubah batas anggaran bulanan"
              className="hover-lift inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--border-ledger)] bg-[var(--surface-subtle)]/90 px-4 text-xs font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-soft)]"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              {summary.budgetLimit !== null ? 'Ubah Batas' : 'Atur Batas'}
            </button>
          </div>
        )}
      </div>

      {isEditingBudget && (
        <form
          onSubmit={handleSubmitBudget}
          className="mt-4 space-y-2 rounded-2xl border border-[var(--border-ledger)]/80 bg-[var(--surface-subtle)]/55 p-3.5"
        >
          <label htmlFor="monthly-budget-input" className="sr-only">
            Nominal batas anggaran bulanan (Rupiah)
          </label>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[var(--ink-secondary)]">
                Rp
              </span>
              <input
                ref={budgetInputRef}
                id="monthly-budget-input"
                type="text"
                inputMode="numeric"
                value={budgetDraft}
                onChange={(e) => {
                  const digits = parseIDRDigits(e.target.value);
                  setBudgetDraft(digits > 0 ? formatPlainNumberID(digits) : '');
                  setBudgetError(null);
                }}
                placeholder="3.000.000"
                className="min-h-[44px] w-full rounded-xl border border-[var(--border-ledger)] bg-[var(--surface-card)] pl-9 pr-3 text-sm font-bold text-[var(--ink-primary)] tabular-nums"
              />
            </div>
            <button
              type="submit"
              aria-label="Simpan batas anggaran"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-hover)]"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setIsEditingBudget(false);
                setBudgetError(null);
              }}
              aria-label="Batal ubah batas anggaran"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-ledger)] bg-[var(--surface-card)] text-[var(--ink-primary)] hover:bg-[var(--border-ledger)]/60"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          {budgetError && (
            <p className="text-xs font-medium text-[#BE123C] dark:text-[#FDA4AF]">
              {budgetError}
            </p>
          )}
          <p className="text-[11px] text-[var(--ink-secondary)]">
            Kosongkan lalu simpan untuk menghapus batas anggaran.
          </p>
        </form>
      )}

      <div className="mt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs sm:text-sm">
          <span className="font-medium text-[var(--ink-secondary)]">
            Progres pemakaian
            {summary.budgetLimit !== null && (
              <span className="ml-1.5 font-semibold text-[var(--ink-primary)] tabular-nums">
                ({summary.usagePercentage.toFixed(1)}%)
              </span>
            )}
          </span>
          {summary.budgetLimit !== null ? (
            <span className="font-bold text-[var(--ink-primary)] tabular-nums">
              {summary.remainingBudget !== null && summary.remainingBudget >= 0
                ? `Sisa ${formatIDRMasked(summary.remainingBudget, isPrivacyMode)}`
                : `Lebih ${formatIDRMasked(Math.abs(summary.remainingBudget ?? 0), isPrivacyMode)}`}
            </span>
          ) : (
            <span className="text-xs text-[var(--ink-secondary)]">
              Atur batas agar sisa dana terpantau
            </span>
          )}
        </div>

        <div
          role="progressbar"
          aria-label="Persentase pemakaian anggaran bulanan"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(clampedBarPercent)}
          className="mt-2.5 h-3 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]"
        >
          <div
            className={`h-full rounded-full transition-[width] duration-300 ${statusMeta.barClass}`}
            style={{
              width:
                summary.budgetLimit !== null ? `${clampedBarPercent}%` : '0%',
            }}
          />
        </div>

        {hasAnyInsight && (
          <div
            className={`mt-4 grid gap-2.5 ${
              hasDailyInsight && topCategory ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {hasDailyInsight && (
              <div className="rounded-2xl border border-[var(--border-ledger)]/75 bg-[var(--surface-subtle)]/65 px-3.5 py-2.5">
                <span className="block text-[11px] font-medium text-[var(--ink-secondary)]">
                  Batas aman harian ({remainingDays} hari tersisa)
                </span>
                <span className="mt-0.5 block text-sm font-bold text-[var(--ink-primary)] tabular-nums">
                  {formatIDRMasked(safeDailyBudget, isPrivacyMode)}/hari
                </span>
              </div>
            )}

            {topCategory && (
              <div className="rounded-2xl border border-[var(--border-ledger)]/75 bg-[var(--surface-subtle)]/65 px-3.5 py-2.5">
                <span className="block text-[11px] font-medium text-[var(--ink-secondary)]">
                  Pos terbesar bulan ini
                </span>
                <span className="mt-0.5 block truncate text-sm font-bold text-[var(--ink-primary)] tabular-nums">
                  {topCategory.category} ({topCategory.percentage.toFixed(1)}%)
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
