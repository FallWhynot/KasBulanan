import {
  Car,
  Film,
  HeartPulse,
  Package,
  ShoppingBag,
  Utensils,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { ExpenseCategory } from '../types/expense';

export interface CategoryMeta {
  label: ExpenseCategory;
  shortLabel: string;
  icon: LucideIcon;
  badgeClass: string;
  iconTileClass: string;
  chartColor: string;
}

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Makan & Minum',
  'Transportasi',
  'Tagihan & Utilitas',
  'Belanja',
  'Hiburan',
  'Kesehatan',
  'Lainnya',
];

export const CATEGORY_META: Record<ExpenseCategory, CategoryMeta> = {
  'Makan & Minum': {
    label: 'Makan & Minum',
    shortLabel: 'Makan',
    icon: Utensils,
    badgeClass:
      'bg-[#EDE9FE] text-[#4C1D95] border-[#DDD6FE] dark:bg-[#3A0E1B] dark:text-[#FDA4AF] dark:border-[#6B1D34]',
    iconTileClass:
      'bg-[#EDE9FE] text-[#5B21B6] dark:bg-[#3A0E1B] dark:text-[#FDA4AF]',
    chartColor: 'var(--chart-cat-1)',
  },
  Transportasi: {
    label: 'Transportasi',
    shortLabel: 'Transport',
    icon: Car,
    badgeClass:
      'bg-[#E0F2FE] text-[#075985] border-[#BAE6FD] dark:bg-[#381421] dark:text-[#FBCFE8] dark:border-[#6B233D]',
    iconTileClass:
      'bg-[#E0F2FE] text-[#0369A1] dark:bg-[#381421] dark:text-[#FB7185]',
    chartColor: 'var(--chart-cat-2)',
  },
  'Tagihan & Utilitas': {
    label: 'Tagihan & Utilitas',
    shortLabel: 'Tagihan',
    icon: Zap,
    badgeClass:
      'bg-[#FEF3C7] text-[#854D0E] border-[#FDE68A] dark:bg-[#3A270B] dark:text-[#FDE047] dark:border-[#634315]',
    iconTileClass:
      'bg-[#FEF3C7] text-[#B45309] dark:bg-[#3A270B] dark:text-[#FBBF24]',
    chartColor: 'var(--chart-cat-3)',
  },
  Belanja: {
    label: 'Belanja',
    shortLabel: 'Belanja',
    icon: ShoppingBag,
    badgeClass:
      'bg-[#FCE7F3] text-[#9D174D] border-[#FBCFE8] dark:bg-[#2F0D16] dark:text-[#FDA4AF] dark:border-[#5C1A2B]',
    iconTileClass:
      'bg-[#FCE7F3] text-[#BE185D] dark:bg-[#2F0D16] dark:text-[#F43F5E]',
    chartColor: 'var(--chart-cat-4)',
  },
  Hiburan: {
    label: 'Hiburan',
    shortLabel: 'Hiburan',
    icon: Film,
    badgeClass:
      'bg-[#E0E7FF] text-[#3730A3] border-[#C7D2FE] dark:bg-[#3A1E0E] dark:text-[#FDBA74] dark:border-[#6B371A]',
    iconTileClass:
      'bg-[#E0E7FF] text-[#4338CA] dark:bg-[#3A1E0E] dark:text-[#FB923C]',
    chartColor: 'var(--chart-cat-5)',
  },
  Kesehatan: {
    label: 'Kesehatan',
    shortLabel: 'Kesehatan',
    icon: HeartPulse,
    badgeClass:
      'bg-[#D1FAE5] text-[#065F46] border-[#A7F3D0] dark:bg-[#0F2E26] dark:text-[#6EE7B7] dark:border-[#1B5243]',
    iconTileClass:
      'bg-[#D1FAE5] text-[#047857] dark:bg-[#0F2E26] dark:text-[#34D399]',
    chartColor: 'var(--chart-cat-6)',
  },
  Lainnya: {
    label: 'Lainnya',
    shortLabel: 'Lainnya',
    icon: Package,
    badgeClass:
      'bg-[#F1F5F9] text-[#334155] border-[#CBD5E1] dark:bg-[#222128] dark:text-[#CBD5E1] dark:border-[#3A3842]',
    iconTileClass:
      'bg-[#F1F5F9] text-[#475569] dark:bg-[#222128] dark:text-[#CBD5E1]',
    chartColor: 'var(--chart-cat-7)',
  },
};

export function isExpenseCategory(value: unknown): value is ExpenseCategory {
  return (
    typeof value === 'string' &&
    (EXPENSE_CATEGORIES as readonly string[]).includes(value)
  );
}
