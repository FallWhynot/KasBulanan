import { isExpenseCategory } from '../constants/categories';
import type { MonthlyBudgetMap, StorageSchema, Transaction } from '../types/expense';

export const STORAGE_KEY = 'expense_tracker_v1';

const MONTH_KEY_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;
const ISO_DATE_REGEX = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export function createEmptySchema(): StorageSchema {
  return {
    version: 1,
    transactions: [],
    budgets: {},
  };
}

function isValidTransaction(item: unknown): item is Transaction {
  if (typeof item !== 'object' || item === null) return false;
  const record = item as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    record.id.trim().length > 0 &&
    typeof record.amount === 'number' &&
    Number.isInteger(record.amount) &&
    record.amount > 0 &&
    isExpenseCategory(record.category) &&
    typeof record.date === 'string' &&
    ISO_DATE_REGEX.test(record.date) &&
    typeof record.note === 'string' &&
    typeof record.createdAt === 'number' &&
    Number.isFinite(record.createdAt)
  );
}

function isValidBudgetMap(value: unknown): value is MonthlyBudgetMap {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  for (const [key, limit] of Object.entries(value)) {
    if (!MONTH_KEY_REGEX.test(key)) return false;
    if (typeof limit !== 'number' || !Number.isFinite(limit) || limit < 0) {
      return false;
    }
  }
  return true;
}

export function validateStoragePayload(
  payload: unknown
): { valid: true; data: StorageSchema } | { valid: false; error: string } {
  if (typeof payload !== 'object' || payload === null) {
    return { valid: false, error: 'Format file JSON tidak valid.' };
  }
  const candidate = payload as Record<string, unknown>;
  if (candidate.version !== 1) {
    return {
      valid: false,
      error: 'Versi skema data tidak didukung (harus versi 1).',
    };
  }
  if (!Array.isArray(candidate.transactions)) {
    return { valid: false, error: 'Daftar transaksi tidak ditemukan atau rusak.' };
  }
  const validTransactions: Transaction[] = [];
  for (let i = 0; i < candidate.transactions.length; i += 1) {
    const item = candidate.transactions[i];
    if (!isValidTransaction(item)) {
      return {
        valid: false,
        error: `Data transaksi pada baris ke-${i + 1} tidak sesuai format.`,
      };
    }
    validTransactions.push({
      id: item.id,
      amount: Math.round(item.amount),
      category: item.category,
      date: item.date,
      note: item.note,
      createdAt: item.createdAt,
    });
  }
  if (!isValidBudgetMap(candidate.budgets)) {
    return { valid: false, error: 'Data anggaran bulanan tidak sesuai format.' };
  }

  const normalizedBudgets: MonthlyBudgetMap = {};
  for (const [k, v] of Object.entries(candidate.budgets)) {
    if (v > 0) {
      normalizedBudgets[k] = Math.round(v);
    }
  }

  return {
    valid: true,
    data: {
      version: 1,
      transactions: validTransactions,
      budgets: normalizedBudgets,
    },
  };
}

export function loadStorageData(): { data: StorageSchema; error: string | null } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { data: createEmptySchema(), error: null };
    }
    const parsed: unknown = JSON.parse(raw);
    const result = validateStoragePayload(parsed);
    if (!result.valid) {
      return {
        data: createEmptySchema(),
        error: `Data lokal tidak dapat dibaca: ${result.error}`,
      };
    }
    return { data: result.data, error: null };
  } catch {
    return {
      data: createEmptySchema(),
      error: 'Gagal membaca penyimpanan lokal browser. Periksa izin penyimpanan browser Anda.',
    };
  }
}

export function saveStorageData(data: StorageSchema): string | null {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return null;
  } catch {
    return 'Gagal menyimpan data ke penyimpanan lokal. Kapasitas browser mungkin penuh.';
  }
}
