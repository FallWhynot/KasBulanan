export type ExpenseCategory =
  | 'Makan & Minum'
  | 'Transportasi'
  | 'Tagihan & Utilitas'
  | 'Belanja'
  | 'Hiburan'
  | 'Kesehatan'
  | 'Lainnya';

export interface Transaction {
  id: string;
  amount: number; // Positive integer in IDR
  category: ExpenseCategory;
  date: string; // ISO 'YYYY-MM-DD'
  note: string;
  createdAt: number; // Unix timestamp ms
}

export interface MonthlyBudgetMap {
  [monthKey: string]: number; // Key format: 'YYYY-MM', value in IDR
}

export interface StorageSchema {
  version: 1;
  transactions: Transaction[];
  budgets: MonthlyBudgetMap;
}

export interface CategoryBreakdown {
  category: ExpenseCategory;
  total: number;
  percentage: number;
}

export interface MonthlySummary {
  monthKey: string;
  totalSpent: number;
  budgetLimit: number | null;
  remainingBudget: number | null;
  usagePercentage: number;
  dailyAverage: number;
  transactionCount: number;
  byCategory: CategoryBreakdown[];
}
