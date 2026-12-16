import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Moon, Settings, Sun } from 'lucide-react';
import { CategoryChart } from './components/CategoryChart';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DataActions } from './components/DataActions';
import { InstallPwaButton } from './components/InstallPwaButton';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MonthSelector } from './components/MonthSelector';
import { MonthlyComparisonChart } from './components/MonthlyComparisonChart';
import { RecurringSection } from './components/RecurringSection';
import { SummaryCards, SummaryHero } from './components/SummaryCards';
import { ToastBanner, type ToastMessage } from './components/ToastBanner';
import {
  TransactionForm,
  type TransactionFormValues,
} from './components/TransactionForm';
import { TransactionList } from './components/TransactionList';
import { UpdateBanner } from './components/UpdateBanner';
import { useExpenses } from './hooks/useExpenses';
import { usePwaUpdater } from './hooks/usePwaUpdater';
import {
  useRecurringTemplates,
  type RecurringTemplate,
} from './hooks/useRecurringTemplates';
import type { ExpenseCategory, Transaction } from './types/expense';
import {
  formatIDR,
  formatMonthLabelID,
  getCurrentMonthKey,
  getMaxDayOfMonth,
  shiftMonthKey,
} from './utils/format';

const THEME_STORAGE_KEY = 'kasbulanan_theme';
const PRIVACY_STORAGE_KEY = 'kasbulanan_privacy';
const LAST_BACKUP_STORAGE_KEY = 'kasbulanan_last_backup_at';

function getInitialPrivacyMode(): boolean {
  try {
    return window.localStorage.getItem(PRIVACY_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function getInitialLastBackupAt(): number | null {
  try {
    const raw = window.localStorage.getItem(LAST_BACKUP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage read error for theme preference.
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [isPrivacyMode, setIsPrivacyMode] = useState<boolean>(getInitialPrivacyMode);
  const [lastBackupAt, setLastBackupAt] = useState<number | null>(getInitialLastBackupAt);
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(getCurrentMonthKey);
  const [monthSlideDir, setMonthSlideDir] = useState<'next' | 'prev' | 'none'>('none');
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | 'ALL'>('ALL');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isDataModalOpen, setIsDataModalOpen] = useState(false);
  const [panelFocusTrigger, setPanelFocusTrigger] = useState(0);
  const [budgetEditTrigger, setBudgetEditTrigger] = useState(0);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const {
    transactions,
    summary,
    monthlyTrend,
    previousMonthBudget,
    recentNotes,
    storageError,
    totalStoredTransactions,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    setMonthlyBudget,
    exportToCSV,
    exportBackupJSON,
    importBackupJSON,
  } = useExpenses(selectedMonthKey);

  const {
    templates: recurringTemplates,
    addTemplate: addRecurringTemplate,
    deleteTemplate: deleteRecurringTemplate,
    markAppliedForMonth,
  } = useRecurringTemplates();

  const pwaUpdater = usePwaUpdater();

  useEffect(() => {
    if (pwaUpdater.offlineReady) {
      setToast({
        id: Date.now(),
        text: 'KasBulanan siap digunakan 100% offline.',
      });
    }
  }, [pwaUpdater.offlineReady]);

  const showToast = useCallback(
    (text: string, options?: { actionLabel?: string; onAction?: () => void }) => {
      setToast({
        id: Date.now(),
        text,
        actionLabel: options?.actionLabel,
        onAction: options?.onAction,
      });
    },
    []
  );

  useEffect(() => {
    setSelectedCategory('ALL');
  }, [selectedMonthKey]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute(
        'content',
        theme === 'dark' ? '#0b0a0d' : '#2e0d72'
      );
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage write error for theme preference.
    }
  }, [theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PRIVACY_STORAGE_KEY, isPrivacyMode ? '1' : '0');
    } catch {
      // Ignore storage write error for privacy preference.
    }
  }, [isPrivacyMode]);

  const handleChangeMonth = useCallback(
    (nextMonthKey: string) => {
      if (nextMonthKey === selectedMonthKey) return;
      setMonthSlideDir(nextMonthKey > selectedMonthKey ? 'next' : 'prev');
      setSelectedMonthKey(nextMonthKey);
    },
    [selectedMonthKey]
  );

  const handleAddSubmit = (values: TransactionFormValues) => {
    addTransaction(values);
    const txMonthKey = values.date.slice(0, 7);
    if (txMonthKey && txMonthKey !== selectedMonthKey) {
      handleChangeMonth(txMonthKey);
      showToast(`Tercatat di ${formatMonthLabelID(txMonthKey)}.`);
    } else {
      showToast(`Pengeluaran ${formatIDR(values.amount)} tercatat.`);
    }
  };

  const handleEditSubmit = (values: TransactionFormValues) => {
    if (!editingTx) return;
    updateTransaction(editingTx.id, values);
    setEditingTx(null);
    showToast('Perubahan transaksi disimpan.');
  };

  const handleSaveBudget = (monthKey: string, limit: number) => {
    setMonthlyBudget(monthKey, limit);
    showToast(
      limit > 0
        ? `Batas anggaran ${formatIDR(limit)} disimpan.`
        : 'Batas anggaran bulanan dihapus.'
    );
  };

  const handleExportCSV = (monthKey?: string) => {
    exportToCSV(monthKey);
    showToast(
      monthKey
        ? `File CSV ${formatMonthLabelID(monthKey)} diunduh.`
        : 'File CSV semua bulan berhasil diunduh.'
    );
  };

  const handleExportJSON = () => {
    exportBackupJSON();
    const now = Date.now();
    setLastBackupAt(now);
    try {
      window.localStorage.setItem(LAST_BACKUP_STORAGE_KEY, String(now));
    } catch {
      // Ignore storage write error for last backup timestamp.
    }
    showToast('File backup JSON berhasil diunduh.');
  };

  const handleApplyRecurring = (items: RecurringTemplate[]) => {
    if (items.length === 0) return;
    const maxDay = getMaxDayOfMonth(selectedMonthKey);
    for (const item of items) {
      const dayStr = String(Math.min(item.dayOfMonth, maxDay)).padStart(2, '0');
      addTransaction({
        amount: item.amount,
        category: item.category,
        date: `${selectedMonthKey}-${dayStr}`,
        note: item.note,
      });
    }
    markAppliedForMonth(
      items.map((i) => i.id),
      selectedMonthKey
    );
    showToast(
      `${items.length} tagihan rutin diterapkan ke ${formatMonthLabelID(selectedMonthKey)}.`
    );
  };

  const handleSelectCategoryFromChart = (category: ExpenseCategory) => {
    setSelectedCategory((prev) => (prev === category ? 'ALL' : category));
    document.getElementById('riwayat')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleQuickAddTrigger = useCallback(() => {
    if (window.matchMedia('(min-width: 1024px)').matches) {
      setPanelFocusTrigger((n) => n + 1);
    } else {
      setEditingTx(null);
      setIsAddModalOpen(true);
    }
  }, []);

  const handleLoadSampleData = useCallback(() => {
    const maxDay = getMaxDayOfMonth(selectedMonthKey);
    const todayDay = Math.min(new Date().getDate(), maxDay);
    const d1 = String(todayDay).padStart(2, '0');
    const d2 = String(Math.max(1, todayDay - 1)).padStart(2, '0');
    const d3 = String(Math.max(1, todayDay - 3)).padStart(2, '0');

    addTransaction({
      amount: 35_000,
      category: 'Makan & Minum',
      date: `${selectedMonthKey}-${d1}`,
      note: 'Kopi & sarapan',
    });
    addTransaction({
      amount: 25_000,
      category: 'Transportasi',
      date: `${selectedMonthKey}-${d1}`,
      note: 'Ojek online',
    });
    addTransaction({
      amount: 145_000,
      category: 'Belanja',
      date: `${selectedMonthKey}-${d2}`,
      note: 'Kebutuhan bulanan',
    });
    addTransaction({
      amount: 350_000,
      category: 'Tagihan & Utilitas',
      date: `${selectedMonthKey}-${d3}`,
      note: 'Internet & listrik',
    });
    if (summary.budgetLimit === null) {
      setMonthlyBudget(selectedMonthKey, 3_000_000);
    }
    showToast('4 data contoh ditambahkan untuk eksplorasi.');
  }, [
    selectedMonthKey,
    addTransaction,
    setMonthlyBudget,
    summary.budgetLimit,
    showToast,
  ]);

  useEffect(() => {
    const handleGlobalShortcut = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (isAddModalOpen || editingTx !== null || isDataModalOpen || deletingTx !== null) {
        return;
      }

      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        handleQuickAddTrigger();
      } else if (e.key === '/') {
        const searchEl = document.getElementById('tx-search-input');
        if (searchEl) {
          e.preventDefault();
          searchEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          searchEl.focus();
        }
      }
    };

    window.addEventListener('keydown', handleGlobalShortcut);
    return () => window.removeEventListener('keydown', handleGlobalShortcut);
  }, [
    isAddModalOpen,
    editingTx,
    isDataModalOpen,
    deletingTx,
    handleQuickAddTrigger,
  ]);

  const highlightedDates = useMemo(
    () => new Set(transactions.map((tx) => tx.date)),
    [transactions]
  );

  const isModalOpen = isAddModalOpen || editingTx !== null;
  const monthSlideClass =
    monthSlideDir === 'next'
      ? 'animate-slide-next'
      : monthSlideDir === 'prev'
        ? 'animate-slide-prev'
        : '';

  return (
    <div className="min-h-dvh text-[var(--ink-primary)]">
      {/* Unified Full-Bleed Top Hero (Brand + Controls + MonthSelector + Nominal + Quick Dock) */}
      <SummaryHero
        summary={summary}
        slideClass={monthSlideClass}
        isPrivacyMode={isPrivacyMode}
        onQuickAdd={handleQuickAddTrigger}
        onEditBudget={() => {
          setBudgetEditTrigger((n) => n + 1);
          document.getElementById('anggaran')?.scrollIntoView({ behavior: 'smooth' });
        }}
        onJumpStatistik={() =>
          document.getElementById('statistik')?.scrollIntoView({ behavior: 'smooth' })
        }
        onJumpRutin={() =>
          document.getElementById('rutin')?.scrollIntoView({ behavior: 'smooth' })
        }
        onPrevMonth={() =>
          handleChangeMonth(shiftMonthKey(selectedMonthKey, -1))
        }
        onNextMonth={() =>
          handleChangeMonth(shiftMonthKey(selectedMonthKey, 1))
        }
        headerSlot={
          <>
            <a
              href="#beranda"
              className="flex min-w-0 items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <img
                src={`${import.meta.env.BASE_URL}favicon.svg`}
                alt=""
                aria-hidden="true"
                className="h-8 w-8 shrink-0 rounded-xl ring-1 ring-white/25 sm:h-9 sm:w-9"
              />
              <h1 className="font-ledger truncate text-[17px] font-bold tracking-tight text-white sm:text-[19px]">
                KasBulanan
              </h1>
            </a>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setIsPrivacyMode((prev) => !prev)}
                aria-pressed={isPrivacyMode}
                aria-label={
                  isPrivacyMode
                    ? 'Tampilkan nominal pengeluaran'
                    : 'Sembunyikan nominal pengeluaran'
                }
                title={isPrivacyMode ? 'Tampilkan nominal' : 'Sembunyikan nominal'}
                className="hover-lift inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/14 text-white hover:bg-white/24 sm:h-11 sm:w-11"
              >
                {isPrivacyMode ? (
                  <EyeOff className="h-[18px] w-[18px] sm:h-5 sm:w-5" aria-hidden="true" />
                ) : (
                  <Eye className="h-[18px] w-[18px] sm:h-5 sm:w-5" aria-hidden="true" />
                )}
              </button>

              <InstallPwaButton
                tone="hero"
                onInstalled={() =>
                  showToast('KasBulanan berhasil dipasang di perangkat Anda.')
                }
              />

              <button
                type="button"
                onClick={() => setIsDataModalOpen(true)}
                aria-label={
                  pwaUpdater.needRefresh
                    ? 'Ekspor data dan pembaruan aplikasi tersedia'
                    : 'Ekspor dan cadangan data'
                }
                title={
                  pwaUpdater.needRefresh
                    ? 'Pembaruan aplikasi tersedia'
                    : 'Ekspor & cadangan data'
                }
                className="hover-lift relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/14 text-white hover:bg-white/24 sm:h-11 sm:w-11"
              >
                <Settings className="h-[18px] w-[18px] sm:h-5 sm:w-5" aria-hidden="true" />
                {pwaUpdater.needRefresh && (
                  <span
                    aria-hidden="true"
                    className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-[#FDA4AF] ring-2 ring-[var(--hero-start)]"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
                aria-label={
                  theme === 'light' ? 'Aktifkan mode gelap' : 'Aktifkan mode terang'
                }
                className="hover-lift group inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/14 text-white hover:bg-white/24 sm:h-11 sm:w-11"
              >
                {theme === 'light' ? (
                  <Moon
                    className="h-[18px] w-[18px] transition-transform duration-200 group-hover:-rotate-12 sm:h-5 sm:w-5"
                    aria-hidden="true"
                  />
                ) : (
                  <Sun
                    className="h-[18px] w-[18px] transition-transform duration-200 group-hover:rotate-45 sm:h-5 sm:w-5"
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>
          </>
        }
        monthSelectorSlot={
          <MonthSelector
            tone="hero"
            selectedMonthKey={selectedMonthKey}
            slideDirection={monthSlideDir}
            highlightedDates={highlightedDates}
            onChangeMonth={handleChangeMonth}
          />
        }
      />

      {/* Main Content */}
      <main className="mx-auto max-w-6xl space-y-5 px-4 pb-28 pt-6 sm:space-y-6 sm:px-6 lg:pb-14 lg:pt-8">
        {storageError && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-[#FDA4AF] bg-[#FFE4E6] px-4 py-3 text-sm text-[#9F1239] dark:border-[#881337] dark:bg-[#3F121D] dark:text-[#FECDD3]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{storageError}</p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
          {/* Primary Column */}
          <div className="space-y-6 sm:space-y-8 lg:col-span-7 xl:col-span-8">
            <div key={`summary-${selectedMonthKey}`} className={monthSlideClass}>
              <SummaryCards
                summary={summary}
                previousMonthBudget={previousMonthBudget}
                isPrivacyMode={isPrivacyMode}
                editTrigger={budgetEditTrigger}
                onSaveBudget={handleSaveBudget}
              />
            </div>

            <MonthlyComparisonChart
              id="statistik"
              monthlyTrend={monthlyTrend}
              isPrivacyMode={isPrivacyMode}
              onSelectMonth={handleChangeMonth}
            />

            <div key={`cat-mobile-${selectedMonthKey}`} className={`lg:hidden ${monthSlideClass}`}>
              <CategoryChart
                breakdown={summary.byCategory}
                totalSpent={summary.totalSpent}
                selectedCategory={selectedCategory}
                isPrivacyMode={isPrivacyMode}
                onSelectCategory={handleSelectCategoryFromChart}
              />
            </div>

            <div key={`list-${selectedMonthKey}`} className={monthSlideClass}>
              <TransactionList
                monthKey={selectedMonthKey}
                transactions={transactions}
                selectedCategory={selectedCategory}
                totalStoredTransactions={totalStoredTransactions}
                isPrivacyMode={isPrivacyMode}
                onChangeCategory={setSelectedCategory}
                onEdit={(tx) => {
                  setIsAddModalOpen(false);
                  setEditingTx(tx);
                }}
                onRequestDelete={(tx) => setDeletingTx(tx)}
                onOpenAddModal={() => {
                  setEditingTx(null);
                  setIsAddModalOpen(true);
                }}
                onLoadSampleData={handleLoadSampleData}
              />
            </div>

            <RecurringSection
              monthKey={selectedMonthKey}
              templates={recurringTemplates}
              isPrivacyMode={isPrivacyMode}
              onAddTemplate={(input) => {
                addRecurringTemplate(input);
                showToast(`Template "${input.note}" ditambahkan.`);
              }}
              onDeleteTemplate={(id) => {
                deleteRecurringTemplate(id);
                showToast('Template tagihan rutin dihapus.');
              }}
              onApplyTemplates={handleApplyRecurring}
            />
          </div>

          {/* Right Column (Desktop): Flowing Split-Pane Quick Form + Category Donut */}
          <aside className="hidden space-y-8 lg:sticky lg:top-20 lg:col-span-5 lg:block lg:border-l lg:border-[var(--border-ledger)]/70 lg:pl-8 xl:col-span-4">
            <TransactionForm
              mode="panel"
              activeMonthKey={selectedMonthKey}
              focusTrigger={panelFocusTrigger}
              recentNotes={recentNotes}
              onSubmit={handleAddSubmit}
            />

            <div key={`cat-desktop-${selectedMonthKey}`} className={monthSlideClass}>
              <CategoryChart
                breakdown={summary.byCategory}
                totalSpent={summary.totalSpent}
                selectedCategory={selectedCategory}
                isPrivacyMode={isPrivacyMode}
                onSelectCategory={handleSelectCategoryFromChart}
              />
            </div>
          </aside>
        </div>
      </main>

      {/* Mobile Bottom Navigation with Active Section Highlight */}
      <MobileBottomNav
        onOpenAddModal={() => {
          setEditingTx(null);
          setIsAddModalOpen(true);
        }}
      />

      {/* Global Toast Feedback & Undo Delete */}
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      {/* In-App PWA Update Notification Banner */}
      <UpdateBanner
        visible={pwaUpdater.needRefresh && !pwaUpdater.isDismissed}
        isUpdating={pwaUpdater.isUpdating}
        onUpdate={() => void pwaUpdater.applyUpdate()}
        onDismiss={pwaUpdater.dismissBanner}
      />

      {/* Add / Edit Modal Dialog */}
      <TransactionForm
        mode="modal"
        open={isModalOpen}
        activeMonthKey={selectedMonthKey}
        editingTransaction={editingTx}
        recentNotes={recentNotes}
        onSubmit={editingTx ? handleEditSubmit : handleAddSubmit}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingTx(null);
        }}
      />

      {/* Hidden-by-default Data & Backup Modal (opened via Settings icon in header) */}
      <DataActions
        open={isDataModalOpen}
        onClose={() => setIsDataModalOpen(false)}
        monthKey={selectedMonthKey}
        monthTransactionCount={transactions.length}
        totalStoredTransactions={totalStoredTransactions}
        lastBackupAt={lastBackupAt}
        updater={pwaUpdater}
        onExportCSV={handleExportCSV}
        onExportJSON={handleExportJSON}
        onImportJSON={importBackupJSON}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deletingTx !== null}
        title="Hapus transaksi ini?"
        description={
          deletingTx
            ? `Transaksi ${deletingTx.category} sebesar ${formatIDR(deletingTx.amount)}${
                deletingTx.note ? ` (${deletingTx.note})` : ''
              } akan dihapus dari bulan ini.`
            : ''
        }
        confirmLabel="Hapus Transaksi"
        cancelLabel="Batal"
        tone="danger"
        onConfirm={() => {
          if (deletingTx) {
            const snapshot = deletingTx;
            deleteTransaction(snapshot.id);
            showToast('Transaksi dihapus.', {
              actionLabel: 'Urungkan',
              onAction: () => {
                addTransaction({
                  amount: snapshot.amount,
                  category: snapshot.category,
                  date: snapshot.date,
                  note: snapshot.note,
                });
              },
            });
          }
          setDeletingTx(null);
        }}
        onCancel={() => setDeletingTx(null)}
      />
    </div>
  );
}
