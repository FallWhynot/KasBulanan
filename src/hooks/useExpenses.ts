import { useCallback, useEffect, useMemo, useState } from 'react';
import { EXPENSE_CATEGORIES } from '../constants/categories';
import type {
  CategoryBreakdown,
  ExpenseCategory,
  MonthlySummary,
  StorageSchema,
  Transaction,
} from '../types/expense';
import {
  formatShortMonthID,
  getDaysElapsedForMonth,
  getTodayISO,
  shiftMonthKey,
} from '../utils/format';
import {
  loadStorageData,
  saveStorageData,
  validateStoragePayload,
} from '../utils/storage';

function generateTransactionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tx_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function escapeCSVField(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface MonthlyTrendPoint {
  monthKey: string;
  label: string;
  total: number;
  budget: number;
  isSelected: boolean;
}

export function useExpenses(selectedMonthKey: string) {
  const initialLoad = useMemo(() => loadStorageData(), []);
  const [store, setStore] = useState<StorageSchema>(initialLoad.data);
  const [storageError, setStorageError] = useState<string | null>(initialLoad.error);

  useEffect(() => {
    const err = saveStorageData(store);
    if (err) {
      setStorageError(err);
    }
  }, [store]);

  const transactions = useMemo<Transaction[]>(() => {
    return store.transactions
      .filter((tx) => tx.date.startsWith(`${selectedMonthKey}-`))
      .sort((a, b) => {
        if (a.date !== b.date) {
          return b.date.localeCompare(a.date);
        }
        return b.createdAt - a.createdAt;
      });
  }, [store.transactions, selectedMonthKey]);

  const summary = useMemo<MonthlySummary>(() => {
    const totalSpent = transactions.reduce((acc, tx) => acc + tx.amount, 0);
    const rawLimit = store.budgets[selectedMonthKey];
    const budgetLimit =
      typeof rawLimit === 'number' && rawLimit > 0 ? rawLimit : null;
    const remainingBudget =
      budgetLimit !== null ? budgetLimit - totalSpent : null;
    const usagePercentage =
      budgetLimit !== null && budgetLimit > 0
        ? Math.round((totalSpent / budgetLimit) * 1000) / 10
        : 0;
    const daysElapsed = getDaysElapsedForMonth(selectedMonthKey);
    const dailyAverage =
      totalSpent > 0 ? Math.round(totalSpent / daysElapsed) : 0;

    const totalsByCat = new Map<ExpenseCategory, number>();
    for (const cat of EXPENSE_CATEGORIES) {
      totalsByCat.set(cat, 0);
    }
    for (const tx of transactions) {
      totalsByCat.set(tx.category, (totalsByCat.get(tx.category) ?? 0) + tx.amount);
    }

    const byCategory: CategoryBreakdown[] = Array.from(totalsByCat.entries())
      .filter(([, total]) => total > 0)
      .map(([category, total]) => ({
        category,
        total,
        percentage:
          totalSpent > 0 ? Math.round((total / totalSpent) * 1000) / 10 : 0,
      }))
      .sort((a, b) => b.total - a.total);

    return {
      monthKey: selectedMonthKey,
      totalSpent,
      budgetLimit,
      remainingBudget,
      usagePercentage,
      dailyAverage,
      transactionCount: transactions.length,
      byCategory,
    };
  }, [transactions, store.budgets, selectedMonthKey]);

  const addTransaction = useCallback(
    (input: Omit<Transaction, 'id' | 'createdAt'>) => {
      const cleanAmount = Math.round(input.amount);
      if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) return;

      const nextTx: Transaction = {
        id: generateTransactionId(),
        amount: cleanAmount,
        category: input.category,
        date: input.date,
        note: input.note.trim(),
        createdAt: Date.now(),
      };

      setStorageError(null);
      setStore((prev) => ({
        ...prev,
        transactions: [nextTx, ...prev.transactions],
      }));
    },
    []
  );

  const updateTransaction = useCallback(
    (id: string, patch: Partial<Omit<Transaction, 'id' | 'createdAt'>>) => {
      setStorageError(null);
      setStore((prev) => ({
        ...prev,
        transactions: prev.transactions.map((tx) => {
          if (tx.id !== id) return tx;
          const nextAmount =
            patch.amount !== undefined ? Math.round(patch.amount) : tx.amount;
          if (!Number.isFinite(nextAmount) || nextAmount <= 0) return tx;
          return {
            ...tx,
            ...patch,
            amount: nextAmount,
            note: patch.note !== undefined ? patch.note.trim() : tx.note,
          };
        }),
      }));
    },
    []
  );

  const deleteTransaction = useCallback((id: string) => {
    setStorageError(null);
    setStore((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((tx) => tx.id !== id),
    }));
  }, []);

  const setMonthlyBudget = useCallback((monthKey: string, limit: number) => {
    const cleanLimit = Math.round(limit);
    setStorageError(null);
    setStore((prev) => {
      const nextBudgets = { ...prev.budgets };
      if (!Number.isFinite(cleanLimit) || cleanLimit <= 0) {
        delete nextBudgets[monthKey];
      } else {
        nextBudgets[monthKey] = cleanLimit;
      }
      return {
        ...prev,
        budgets: nextBudgets,
      };
    });
  }, []);

  const exportToCSV = useCallback(
    (monthKey?: string) => {
      const targetList = monthKey
        ? store.transactions.filter((tx) => tx.date.startsWith(`${monthKey}-`))
        : store.transactions;

      const sorted = [...targetList].sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.createdAt - a.createdAt;
      });

      const header = ['Tanggal', 'Kategori', 'Nominal (IDR)', 'Catatan'];
      const rows = sorted.map((tx) => [
        escapeCSVField(tx.date),
        escapeCSVField(tx.category),
        String(tx.amount),
        escapeCSVField(tx.note),
      ]);

      // UTF-8 BOM ensures Excel renders Indonesian characters cleanly.
      const csvContent =
        '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
      const suffix = monthKey ?? 'semua';
      triggerFileDownload(
        csvContent,
        `pengeluaran-${suffix}.csv`,
        'text/csv;charset=utf-8;'
      );
    },
    [store.transactions]
  );

  const exportBackupJSON = useCallback(() => {
    const jsonString = JSON.stringify(store, null, 2);
    triggerFileDownload(
      jsonString,
      `kasbulanan-backup-${getTodayISO()}.json`,
      'application/json;charset=utf-8;'
    );
  }, [store]);

  const importBackupJSON = useCallback(
    (jsonString: string): { success: boolean; error?: string } => {
      try {
        const parsed: unknown = JSON.parse(jsonString);
        const validation = validateStoragePayload(parsed);
        if (!validation.valid) {
          return { success: false, error: validation.error };
        }
        setStorageError(null);
        setStore(validation.data);
        return { success: true };
      } catch {
        return {
          success: false,
          error: 'File tidak dapat diparsing sebagai JSON yang valid.',
        };
      }
    },
    []
  );

  const monthlyTrend = useMemo<MonthlyTrendPoint[]>(() => {
    const keys: string[] = [];
    for (let offset = -5; offset <= 0; offset += 1) {
      keys.push(shiftMonthKey(selectedMonthKey, offset));
    }
    const totals = new Map<string, number>();
    for (const key of keys) {
      totals.set(key, 0);
    }
    for (const tx of store.transactions) {
      const txMonth = tx.date.slice(0, 7);
      if (totals.has(txMonth)) {
        totals.set(txMonth, (totals.get(txMonth) ?? 0) + tx.amount);
      }
    }
    return keys.map((key) => ({
      monthKey: key,
      label: formatShortMonthID(key),
      total: totals.get(key) ?? 0,
      budget: store.budgets[key] ?? 0,
      isSelected: key === selectedMonthKey,
    }));
  }, [store.transactions, store.budgets, selectedMonthKey]);

  const previousMonthBudget = useMemo<number | null>(() => {
    const prevKey = shiftMonthKey(selectedMonthKey, -1);
    const val = store.budgets[prevKey];
    return typeof val === 'number' && val > 0 ? val : null;
  }, [store.budgets, selectedMonthKey]);

  const recentNotes = useMemo<string[]>(() => {
    const seen = new Set<string>();
    const result: string[] = [];
    const sorted = [...store.transactions].sort(
      (a, b) => b.createdAt - a.createdAt
    );
    for (const tx of sorted) {
      const clean = tx.note.trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(clean);
      if (result.length >= 5) break;
    }
    return result;
  }, [store.transactions]);

  return {
    transactions,
    summary,
    monthlyTrend,
    previousMonthBudget,
    recentNotes,
    storageError,
    totalStoredTransactions: store.transactions.length,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    setMonthlyBudget,
    exportToCSV,
    exportBackupJSON,
    importBackupJSON,
  };
}
