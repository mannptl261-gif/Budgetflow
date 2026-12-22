/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import { Expense, Budget, CATEGORIES, PAYMENT_METHODS, CategoryType, PaymentMethod } from '../types';
import { subDays, format } from 'date-fns';

function createSampleData(): Expense[] {
  const now = new Date();
  return [
    {
      id: 'sample-1',
      amount: 1240,
      title: 'Organic Farmers Market',
      category: 'Food',
      paymentMethod: 'Debit Card',
      date: format(now, 'yyyy-MM-dd'),
      note: 'Weekly fresh produce and pantry staples',
      createdAt: now.toISOString(),
    },
    {
      id: 'sample-2',
      amount: 649,
      title: 'Streaming & Cloud Bundle',
      category: 'Entertainment',
      paymentMethod: 'Credit Card',
      date: format(subDays(now, 1), 'yyyy-MM-dd'),
      createdAt: subDays(now, 1).toISOString(),
    },
    {
      id: 'sample-3',
      amount: 2150,
      title: 'Running Sneakers',
      category: 'Shopping',
      paymentMethod: 'UPI',
      date: format(subDays(now, 2), 'yyyy-MM-dd'),
      note: 'Seasonal workout gear',
      createdAt: subDays(now, 2).toISOString(),
    },
    {
      id: 'sample-4',
      amount: 380,
      title: 'Airport Metro & Cab',
      category: 'Transport',
      paymentMethod: 'UPI',
      date: format(subDays(now, 3), 'yyyy-MM-dd'),
      createdAt: subDays(now, 3).toISOString(),
    },
    {
      id: 'sample-5',
      amount: 2450,
      title: 'Electricity & Fiber Bill',
      category: 'Bills',
      paymentMethod: 'Bank Transfer',
      date: format(subDays(now, 4), 'yyyy-MM-dd'),
      createdAt: subDays(now, 4).toISOString(),
    },
    {
      id: 'sample-6',
      amount: 890,
      title: 'Specialty Coffee & Lunch',
      category: 'Food',
      paymentMethod: 'Credit Card',
      date: format(subDays(now, 5), 'yyyy-MM-dd'),
      createdAt: subDays(now, 5).toISOString(),
    },
  ];
}

const DEFAULT_BUDGET: Budget = {
  monthlyLimit: 15000,
  currency: '₹',
  holderName: 'Personal Account',
};

const VALID_CATEGORIES = new Set(Object.keys(CATEGORIES));
const VALID_METHODS = new Set(Object.keys(PAYMENT_METHODS));

export function useBudgetStore() {
  const [expenses, setExpenses] = useState<Expense[]>(() => {
    try {
      const saved = localStorage.getItem('budgetflow_expenses');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      return createSampleData();
    } catch {
      return createSampleData();
    }
  });

  const [budget, setBudget] = useState<Budget>(() => {
    try {
      const saved = localStorage.getItem('budgetflow_budget');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          monthlyLimit: typeof parsed.monthlyLimit === 'number' && parsed.monthlyLimit >= 0 ? parsed.monthlyLimit : DEFAULT_BUDGET.monthlyLimit,
          currency: typeof parsed.currency === 'string' && parsed.currency ? parsed.currency : DEFAULT_BUDGET.currency,
          holderName: typeof parsed.holderName === 'string' && parsed.holderName.trim() ? parsed.holderName : DEFAULT_BUDGET.holderName,
        };
      }
      return DEFAULT_BUDGET;
    } catch {
      return DEFAULT_BUDGET;
    }
  });

  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem('budgetflow_darkmode');
      if (saved !== null) return saved === 'true';
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('budgetflow_expenses', JSON.stringify(expenses));
    } catch {
      // Ignore storage quota errors
    }
  }, [expenses]);

  useEffect(() => {
    try {
      localStorage.setItem('budgetflow_budget', JSON.stringify(budget));
    } catch {
      // Ignore storage quota errors
    }
  }, [budget]);

  useEffect(() => {
    try {
      localStorage.setItem('budgetflow_darkmode', String(isDarkMode));
    } catch {
      // Ignore storage quota errors
    }
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const addExpense = useCallback((expense: Omit<Expense, 'id' | 'createdAt'>) => {
    const id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;

    const newExpense: Expense = {
      ...expense,
      id,
      createdAt: new Date().toISOString(),
    };
    setExpenses((prev) => [newExpense, ...prev]);
    return newExpense;
  }, []);

  const deleteExpense = useCallback((id: string): Expense | undefined => {
    let removed: Expense | undefined;
    setExpenses((prev) => {
      removed = prev.find((e) => e.id === id);
      return prev.filter((e) => e.id !== id);
    });
    return removed;
  }, []);

  const restoreExpense = useCallback((expense: Expense) => {
    setExpenses((prev) => {
      if (prev.some((e) => e.id === expense.id)) return prev;
      return [expense, ...prev].sort((a, b) => b.date.localeCompare(a.date));
    });
  }, []);

  const updateExpense = useCallback((id: string, updates: Partial<Expense>) => {
    setExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, ...updates } : e)));
  }, []);

  const clearAllExpenses = useCallback(() => {
    setExpenses([]);
  }, []);

  const restoreSampleData = useCallback(() => {
    setExpenses(createSampleData());
  }, []);

  const importExpenses = useCallback((rawData: unknown): { imported: number; error?: string } => {
    if (!Array.isArray(rawData)) {
      return { imported: 0, error: 'Backup file must contain a JSON array of expenses.' };
    }

    const sanitized: Expense[] = [];
    for (const item of rawData) {
      if (!item || typeof item !== 'object') continue;
      const candidate = item as Record<string, unknown>;
      const amount = Number(candidate.amount);
      const title = typeof candidate.title === 'string' ? candidate.title.trim() : '';
      const date = typeof candidate.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(candidate.date)
        ? candidate.date
        : format(new Date(), 'yyyy-MM-dd');
      const category = VALID_CATEGORIES.has(String(candidate.category))
        ? (String(candidate.category) as CategoryType)
        : 'Other';
      const paymentMethod = VALID_METHODS.has(String(candidate.paymentMethod))
        ? (String(candidate.paymentMethod) as PaymentMethod)
        : 'UPI';

      if (!title || !Number.isFinite(amount) || amount <= 0) continue;

      sanitized.push({
        id:
          typeof candidate.id === 'string' && candidate.id.trim()
            ? candidate.id
            : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
        amount,
        title,
        category,
        paymentMethod,
        date,
        note: typeof candidate.note === 'string' ? candidate.note.trim() : undefined,
        createdAt: typeof candidate.createdAt === 'string' ? candidate.createdAt : new Date().toISOString(),
      });
    }

    if (sanitized.length === 0) {
      return { imported: 0, error: 'No valid expense entries were found in this file.' };
    }

    setExpenses((prev) => {
      const existingIds = new Set(prev.map((e) => e.id));
      const uniqueNew = sanitized.filter((e) => !existingIds.has(e.id));
      return [...uniqueNew, ...prev];
    });

    return { imported: sanitized.length };
  }, []);

  return {
    expenses,
    budget,
    isDarkMode,
    setBudget,
    setIsDarkMode,
    addExpense,
    deleteExpense,
    restoreExpense,
    updateExpense,
    clearAllExpenses,
    restoreSampleData,
    importExpenses,
  };
}
