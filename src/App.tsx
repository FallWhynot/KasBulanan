import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Moon, Sun } from 'lucide-react';
import { CategoryChart } from './components/CategoryChart';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DataActions } from './components/DataActions';
import { InstallPwaButton } from './components/InstallPwaButton';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MonthSelector } from './components/MonthSelector';
import { MonthlyComparisonChart } from './components/MonthlyComparisonChart';
import { SummaryCards } from './components/SummaryCards';
import { ToastBanner, type ToastMessage } from './components/ToastBanner';
import {
  TransactionForm,
  type TransactionFormValues,
} from './components/TransactionForm';
import { TransactionList } from './components/TransactionList';
import { useExpenses } from './hooks/useExpenses';
import type { ExpenseCategory, Transaction } from './types/expense';
import {
  formatIDR,
  formatMonthLabelID,
  getCurrentMonthKey,
} from './utils/format';

const THEME_STORAGE_KEY = 'kasbulanan_theme';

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
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(getCurrentMonthKey);
  const [monthSlideDir, setMonthSlideDir] = useState<'next' | 'prev' | 'none'>('none');
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | 'ALL'>('ALL');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [panelFocusTrigger, setPanelFocusTrigger] = useState(0);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const {
    transactions,
    summary,
    monthlyTrend,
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
        theme === 'dark' ? '#0b0a0d' : '#f6f7fb'
      );
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage write error for theme preference.
    }
  }, [theme]);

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
      `File CSV ${formatMonthLabelID(monthKey ?? selectedMonthKey)} diunduh.`
    );
  };

  const handleExportJSON = () => {
    exportBackupJSON();
    showToast('File backup JSON berhasil diunduh.');
  };

  const handleSelectCategoryFromChart = (category: ExpenseCategory) => {
    setSelectedCategory((prev) => (prev === category ? 'ALL' : category));
    document.getElementById('riwayat')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleQuickAddTrigger = () => {
    if (window.matchMedia('(min-width: 1024px)').matches) {
      setPanelFocusTrigger((n) => n + 1);
    } else {
      setEditingTx(null);
      setIsAddModalOpen(true);
    }
  };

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
      {/* Header (solid for smooth mobile scroll & strict R-10 glass dose cap) */}
      <header className="sticky top-0 z-20 border-b border-[var(--border-ledger)]/60 bg-[var(--surface-page)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <h1 className="sr-only">KasBulanan</h1>

          <MonthSelector
            selectedMonthKey={selectedMonthKey}
            slideDirection={monthSlideDir}
            highlightedDates={highlightedDates}
            onChangeMonth={handleChangeMonth}
          />

          <div className="flex shrink-0 items-center gap-2">
            <InstallPwaButton
              onInstalled={() =>
                showToast('KasBulanan berhasil dipasang di perangkat Anda.')
              }
            />

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              aria-label={
                theme === 'light' ? 'Aktifkan mode gelap' : 'Aktifkan mode terang'
              }
              className="hover-lift group inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--surface-subtle)] text-[var(--ink-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)]"
            >
              {theme === 'light' ? (
                <Moon
                  className="h-5 w-5 transition-transform duration-200 group-hover:-rotate-12"
                  aria-hidden="true"
                />
              ) : (
                <Sun
                  className="h-5 w-5 transition-transform duration-200 group-hover:rotate-45"
                  aria-hidden="true"
                />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl space-y-6 px-4 pb-28 pt-5 sm:px-6 lg:pb-14 lg:pt-7">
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
          <div className="space-y-7 lg:col-span-7 xl:col-span-8">
            <div key={`summary-${selectedMonthKey}`} className={monthSlideClass}>
              <SummaryCards
                summary={summary}
                totalStoredTransactions={totalStoredTransactions}
                onSaveBudget={handleSaveBudget}
                onQuickAdd={handleQuickAddTrigger}
                onExportCSV={() => handleExportCSV(selectedMonthKey)}
                onExportJSON={handleExportJSON}
              />
            </div>

            <MonthlyComparisonChart
              id="statistik"
              monthlyTrend={monthlyTrend}
              onSelectMonth={handleChangeMonth}
            />

            <div key={`cat-mobile-${selectedMonthKey}`} className={`lg:hidden ${monthSlideClass}`}>
              <CategoryChart
                breakdown={summary.byCategory}
                totalSpent={summary.totalSpent}
                selectedCategory={selectedCategory}
                onSelectCategory={handleSelectCategoryFromChart}
              />
            </div>

            <div key={`list-${selectedMonthKey}`} className={monthSlideClass}>
              <TransactionList
                monthKey={selectedMonthKey}
                transactions={transactions}
                selectedCategory={selectedCategory}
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
              />
            </div>

            <div id="data" className="scroll-mt-20">
              <DataActions
                monthKey={selectedMonthKey}
                monthTransactionCount={transactions.length}
                totalStoredTransactions={totalStoredTransactions}
                onExportCSV={handleExportCSV}
                onExportJSON={handleExportJSON}
                onImportJSON={importBackupJSON}
              />
            </div>
          </div>

          {/* Right Column (Desktop): Flowing Split-Pane Quick Form + Category Donut */}
          <aside className="hidden space-y-8 lg:sticky lg:top-20 lg:col-span-5 lg:block lg:border-l lg:border-[var(--border-ledger)]/70 lg:pl-8 xl:col-span-4">
            <TransactionForm
              mode="panel"
              activeMonthKey={selectedMonthKey}
              focusTrigger={panelFocusTrigger}
              onSubmit={handleAddSubmit}
            />

            <div key={`cat-desktop-${selectedMonthKey}`} className={monthSlideClass}>
              <CategoryChart
                breakdown={summary.byCategory}
                totalSpent={summary.totalSpent}
                selectedCategory={selectedCategory}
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

      {/* Add / Edit Modal Dialog */}
      <TransactionForm
        mode="modal"
        open={isModalOpen}
        activeMonthKey={selectedMonthKey}
        editingTransaction={editingTx}
        onSubmit={editingTx ? handleEditSubmit : handleAddSubmit}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingTx(null);
        }}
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
