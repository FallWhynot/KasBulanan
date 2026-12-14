import { useCallback, useEffect, useState } from 'react';
import { isExpenseCategory } from '../constants/categories';
import type { ExpenseCategory } from '../types/expense';

const RECURRING_STORAGE_KEY = 'kasbulanan_recurring_v1';

export interface RecurringTemplate {
  id: string;
  amount: number;
  category: ExpenseCategory;
  note: string;
  dayOfMonth: number;
  appliedMonthKeys: string[];
}

function generateTemplateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `rec_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function loadTemplates(): RecurringTemplate[] {
  try {
    const raw = window.localStorage.getItem(RECURRING_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: RecurringTemplate[] = [];
    for (const item of parsed) {
      if (typeof item !== 'object' || item === null) continue;
      const obj = item as Record<string, unknown>;
      if (
        typeof obj.id === 'string' &&
        typeof obj.amount === 'number' &&
        obj.amount > 0 &&
        isExpenseCategory(obj.category) &&
        typeof obj.note === 'string' &&
        typeof obj.dayOfMonth === 'number'
      ) {
        const applied = Array.isArray(obj.appliedMonthKeys)
          ? obj.appliedMonthKeys.filter((k): k is string => typeof k === 'string')
          : [];
        valid.push({
          id: obj.id,
          amount: Math.round(obj.amount),
          category: obj.category,
          note: obj.note.trim(),
          dayOfMonth: Math.min(28, Math.max(1, Math.round(obj.dayOfMonth))),
          appliedMonthKeys: applied,
        });
      }
    }
    return valid;
  } catch {
    return [];
  }
}

export function useRecurringTemplates() {
  const [templates, setTemplates] = useState<RecurringTemplate[]>(loadTemplates);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        RECURRING_STORAGE_KEY,
        JSON.stringify(templates)
      );
    } catch {
      // Ignore storage write failure for optional recurring templates.
    }
  }, [templates]);

  const addTemplate = useCallback(
    (input: {
      amount: number;
      category: ExpenseCategory;
      note: string;
      dayOfMonth: number;
    }) => {
      const cleanAmount = Math.round(input.amount);
      if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) return;
      const next: RecurringTemplate = {
        id: generateTemplateId(),
        amount: cleanAmount,
        category: input.category,
        note: input.note.trim(),
        dayOfMonth: Math.min(28, Math.max(1, Math.round(input.dayOfMonth))),
        appliedMonthKeys: [],
      };
      setTemplates((prev) => [next, ...prev]);
    },
    []
  );

  const deleteTemplate = useCallback((id: string) => {
    setTemplates((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const markAppliedForMonth = useCallback((ids: string[], monthKey: string) => {
    const idSet = new Set(ids);
    setTemplates((prev) =>
      prev.map((t) => {
        if (!idSet.has(t.id) || t.appliedMonthKeys.includes(monthKey)) {
          return t;
        }
        return {
          ...t,
          appliedMonthKeys: [...t.appliedMonthKeys, monthKey],
        };
      })
    );
  }, []);

  return {
    templates,
    addTemplate,
    deleteTemplate,
    markAppliedForMonth,
  };
}
