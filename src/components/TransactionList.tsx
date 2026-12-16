import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { CATEGORY_META } from '../constants/categories';
import type { ExpenseCategory, Transaction } from '../types/expense';
import { formatDateID, formatIDRMasked, formatMonthLabelID } from '../utils/format';
import { CategoryDropdown } from './CategoryDropdown';

interface TransactionListProps {
  monthKey: string;
  transactions: Transaction[];
  selectedCategory: ExpenseCategory | 'ALL';
  totalStoredTransactions?: number;
  isPrivacyMode?: boolean;
  onChangeCategory: (category: ExpenseCategory | 'ALL') => void;
  onEdit: (transaction: Transaction) => void;
  onRequestDelete: (transaction: Transaction) => void;
  onOpenAddModal: () => void;
  onLoadSampleData?: () => void;
}

interface DateGroup {
  date: string;
  subtotal: number;
  items: Transaction[];
}

export function TransactionList({
  monthKey,
  transactions,
  selectedCategory,
  totalStoredTransactions = 0,
  isPrivacyMode = false,
  onChangeCategory,
  onEdit,
  onRequestDelete,
  onOpenAddModal,
  onLoadSampleData,
}: TransactionListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'largest'>('newest');

  const categoryCounts = useMemo(() => {
    const counts: Partial<Record<ExpenseCategory, number>> = {};
    for (const tx of transactions) {
      counts[tx.category] = (counts[tx.category] ?? 0) + 1;
    }
    return counts;
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (selectedCategory !== 'ALL' && tx.category !== selectedCategory) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        tx.note.toLowerCase().includes(normalizedQuery) ||
        tx.category.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [transactions, searchQuery, selectedCategory]);

  const sortedByLargest = useMemo(() => {
    if (sortBy !== 'largest') return [];
    return [...filteredTransactions].sort((a, b) => {
      if (b.amount !== a.amount) return b.amount - a.amount;
      return b.createdAt - a.createdAt;
    });
  }, [filteredTransactions, sortBy]);

  const groupedByDate = useMemo<DateGroup[]>(() => {
    if (sortBy !== 'newest') return [];
    const map = new Map<string, Transaction[]>();
    for (const tx of filteredTransactions) {
      const list = map.get(tx.date) ?? [];
      list.push(tx);
      map.set(tx.date, list);
    }
    return Array.from(map.entries()).map(([date, items]) => ({
      date,
      subtotal: items.reduce((acc, item) => acc + item.amount, 0),
      items,
    }));
  }, [filteredTransactions, sortBy]);

  const hasActiveFilter =
    searchQuery.trim().length > 0 || selectedCategory !== 'ALL';

  const renderTransactionRow = (tx: Transaction, showInlineDate = false) => {
    const meta = CATEGORY_META[tx.category];
    const Icon = meta.icon;

    return (
      <li
        key={tx.id}
        className="group flex items-start justify-between gap-2.5 rounded-2xl px-1.5 py-3 transition-all duration-200 hover:bg-white/12 sm:items-center sm:gap-3 sm:px-3"
      >
        <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
          <span
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15 text-white transition-transform duration-200 group-hover:scale-105 sm:h-11 sm:w-11"
            aria-hidden="true"
          >
            <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2 sm:block">
              <p className="truncate text-sm font-semibold text-white">
                {tx.note ? (
                  tx.note
                ) : (
                  <span className="font-normal italic text-white/75">
                    Tanpa catatan
                  </span>
                )}
              </p>
              <span className="shrink-0 text-sm font-bold text-white tabular-nums sm:hidden">
                -{formatIDRMasked(tx.amount, isPrivacyMode)}
              </span>
            </div>

            <div className="mt-0.5 flex items-center justify-between gap-2">
              <p className="truncate text-xs font-medium text-white/80">
                {meta.label}
                {showInlineDate && (
                  <span className="tabular-nums">
                    {' '}
                    • {formatDateID(tx.date).replace(/^[^,]+,\s*/, '')}
                  </span>
                )}
              </p>

              <div className="flex shrink-0 items-center gap-0.5 sm:hidden">
                <button
                  type="button"
                  onClick={() => onEdit(tx)}
                  aria-label={`Ubah transaksi ${tx.note || tx.category}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/18 hover:text-white active:scale-95"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onRequestDelete(tx)}
                  aria-label={`Hapus transaksi ${tx.note || tx.category}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-rose-500/35 hover:text-white active:scale-95"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="hidden shrink-0 items-center gap-1 sm:flex">
          <span className="mr-2 text-[15px] font-bold text-white tabular-nums">
            -{formatIDRMasked(tx.amount, isPrivacyMode)}
          </span>

          <button
            type="button"
            onClick={() => onEdit(tx)}
            aria-label={`Ubah transaksi ${tx.note || tx.category}`}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/18 hover:text-white active:scale-95"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onRequestDelete(tx)}
            aria-label={`Hapus transaksi ${tx.note || tx.category}`}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-rose-500/35 hover:text-white active:scale-95"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </li>
    );
  };

  return (
    <section
      id="riwayat"
      aria-label="Riwayat transaksi"
      className="history-wallet-surface relative scroll-mt-20 rounded-3xl p-4 text-white shadow-sm sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-ledger text-[17px] font-bold text-white sm:text-[19px]">
            Riwayat transaksi
          </h2>
          <p className="mt-0.5 text-xs font-medium text-white/80 tabular-nums sm:text-[13px]">
            Menampilkan {filteredTransactions.length} dari {transactions.length} catatan
          </p>
        </div>

        {transactions.length > 1 && (
          <div
            role="group"
            aria-label="Urutkan transaksi"
            className="inline-flex rounded-full border border-white/20 bg-white/12 p-1"
          >
            <button
              type="button"
              onClick={() => setSortBy('newest')}
              aria-pressed={sortBy === 'newest'}
              className={
                sortBy === 'newest'
                  ? 'min-h-[32px] rounded-full bg-white px-3.5 text-xs font-bold text-[var(--hero-start)] transition-colors'
                  : 'min-h-[32px] rounded-full px-3.5 text-xs font-semibold text-white/85 hover:text-white'
              }
            >
              Terbaru
            </button>
            <button
              type="button"
              onClick={() => setSortBy('largest')}
              aria-pressed={sortBy === 'largest'}
              className={
                sortBy === 'largest'
                  ? 'min-h-[32px] rounded-full bg-white px-3.5 text-xs font-bold text-[var(--hero-start)] transition-colors'
                  : 'min-h-[32px] rounded-full px-3.5 text-xs font-semibold text-white/85 hover:text-white'
              }
            >
              Terbesar
            </button>
          </div>
        )}
      </div>

      {/* Filter Bar */}
      {transactions.length > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-7">
            <label
              htmlFor="tx-search-input"
              className="mb-1 block text-xs font-semibold text-white/85"
            >
              Cari catatan
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/75"
                aria-hidden="true"
              />
              <input
                id="tx-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kopi, bensin, listrik..."
                className="min-h-[44px] w-full rounded-2xl border border-white/25 bg-white/14 pl-9 pr-10 text-sm text-white placeholder:text-white/65 transition-colors focus:border-white/50 focus:bg-white/18"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus kata kunci pencarian"
                  className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-white/80 hover:bg-white/15 hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="sm:col-span-5">
            <label
              id="tx-category-filter-label"
              htmlFor="tx-category-filter"
              className="mb-1 block text-xs font-semibold text-white/85"
            >
              Filter kategori
            </label>
            <CategoryDropdown
              id="tx-category-filter"
              labelId="tx-category-filter-label"
              value={selectedCategory}
              onChange={onChangeCategory}
              totalCount={transactions.length}
              categoryCounts={categoryCounts}
            />
          </div>
        </div>
      )}

      {/* Active Category Filter Pill */}
      {selectedCategory !== 'ALL' && (
        <div className="mt-3 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-semibold text-white">
            Kategori: {selectedCategory}
            <button
              type="button"
              onClick={() => onChangeCategory('ALL')}
              aria-label="Hapus filter kategori"
              className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-white hover:text-[var(--hero-start)]"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </span>
        </div>
      )}

      {/* Empty State: No transactions in month */}
      {transactions.length === 0 ? (
        <div className="mt-4 py-9 text-center">
          <p className="font-ledger text-base font-bold text-white sm:text-lg">
            Belum ada pengeluaran di {formatMonthLabelID(monthKey)}
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-white/80">
            Catat pengeluaran harian Anda agar sisa anggaran, porsi kategori, dan tren bulanan langsung terhitung.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onOpenAddModal}
              className="hover-lift inline-flex min-h-[46px] items-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-[var(--hero-start)] hover:bg-white/95"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Catat Pengeluaran Pertama
            </button>
            {totalStoredTransactions === 0 && onLoadSampleData && (
              <button
                type="button"
                onClick={onLoadSampleData}
                className="hover-lift inline-flex min-h-[46px] items-center rounded-full border border-white/25 bg-white/12 px-5 text-sm font-semibold text-white hover:bg-white/20"
              >
                Coba Data Contoh
              </button>
            )}
          </div>
        </div>
      ) : filteredTransactions.length === 0 ? (
        /* Empty State: Filtered to zero */
        <div className="mt-4 py-9 text-center">
          <p className="text-sm font-semibold text-white">
            Tidak ada transaksi yang cocok dengan filter
          </p>
          <p className="mt-1 text-xs text-white/80">
            Ubah kata kunci pencarian atau pilih kategori lain untuk melihat catatan lainnya.
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                onChangeCategory('ALL');
              }}
              className="hover-lift mt-4 min-h-[44px] rounded-full bg-white px-5 text-sm font-bold text-[var(--hero-start)] hover:bg-white/95"
            >
              Reset Filter
            </button>
          )}
        </div>
      ) : sortBy === 'largest' ? (
        /* Sorted by Largest Amount */
        <ul className="mt-5 divide-y divide-white/15">
          {sortedByLargest.map((tx) => renderTransactionRow(tx, true))}
        </ul>
      ) : (
        /* Grouped by Date */
        <div className="mt-5 space-y-6">
          {groupedByDate.map((group) => (
            <div key={group.date}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/20 pb-2">
                <h3 className="text-xs font-semibold text-white/85">
                  {formatDateID(group.date)}
                </h3>
                <span className="text-xs font-bold text-white tabular-nums">
                  {formatIDRMasked(group.subtotal, isPrivacyMode)}
                </span>
              </div>

              <ul className="divide-y divide-white/12">
                {group.items.map((tx) => renderTransactionRow(tx, false))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
