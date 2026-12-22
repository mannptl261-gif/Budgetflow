/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  collection,
  doc,
  query,
  where,
  limit,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  writeBatch,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { subDays, format } from 'date-fns';
import { Expense, Budget, CategoryType, PaymentMethod } from '../types';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  VALID_CATEGORY_SET,
  VALID_PAYMENT_METHOD_SET,
  VALID_CURRENCY_SET,
  DATE_REGEX,
  MAX_TITLE_LENGTH,
  MAX_NOTE_LENGTH,
  MAX_HOLDER_NAME_LENGTH,
  MAX_AMOUNT,
  MAX_MONTHLY_LIMIT,
  MAX_EXPENSES_LIMIT,
  clampString,
  sanitizeId,
} from '../lib/validationConstants';

const DEFAULT_BUDGET: Budget = {
  monthlyLimit: 15000,
  currency: '₹',
  holderName: 'Personal Account',
};

function createSampleData(): Array<Omit<Expense, 'createdAt'>> {
  const now = new Date();
  return [
    {
      id: `sample-${Date.now().toString(36)}-1`,
      amount: 1240,
      title: 'Organic Farmers Market',
      category: 'Food',
      paymentMethod: 'Debit Card',
      date: format(now, 'yyyy-MM-dd'),
      note: 'Weekly fresh produce and pantry staples',
    },
    {
      id: `sample-${Date.now().toString(36)}-2`,
      amount: 649,
      title: 'Streaming & Cloud Bundle',
      category: 'Entertainment',
      paymentMethod: 'Credit Card',
      date: format(subDays(now, 1), 'yyyy-MM-dd'),
    },
    {
      id: `sample-${Date.now().toString(36)}-3`,
      amount: 2150,
      title: 'Running Sneakers',
      category: 'Shopping',
      paymentMethod: 'UPI',
      date: format(subDays(now, 2), 'yyyy-MM-dd'),
      note: 'Seasonal workout gear',
    },
    {
      id: `sample-${Date.now().toString(36)}-4`,
      amount: 380,
      title: 'Airport Metro & Cab',
      category: 'Transport',
      paymentMethod: 'UPI',
      date: format(subDays(now, 3), 'yyyy-MM-dd'),
    },
    {
      id: `sample-${Date.now().toString(36)}-5`,
      amount: 2450,
      title: 'Electricity & Fiber Bill',
      category: 'Bills',
      paymentMethod: 'Bank Transfer',
      date: format(subDays(now, 4), 'yyyy-MM-dd'),
    },
    {
      id: `sample-${Date.now().toString(36)}-6`,
      amount: 890,
      title: 'Specialty Coffee & Lunch',
      category: 'Food',
      paymentMethod: 'Credit Card',
      date: format(subDays(now, 5), 'yyyy-MM-dd'),
    },
  ];
}

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  return new Date().toISOString();
}

function generateExpenseId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `exp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function sanitizeBudget(next: Budget): Budget {
  const numericLimit = Number(next.monthlyLimit);
  const monthlyLimit = Number.isFinite(numericLimit)
    ? Math.min(Math.max(0, Math.round(numericLimit * 100) / 100), MAX_MONTHLY_LIMIT)
    : DEFAULT_BUDGET.monthlyLimit;
  const currency = VALID_CURRENCY_SET.has(next.currency) ? next.currency : DEFAULT_BUDGET.currency;
  const holderName =
    clampString(next.holderName || '', MAX_HOLDER_NAME_LENGTH) || DEFAULT_BUDGET.holderName || 'Personal Account';
  return { monthlyLimit, currency, holderName };
}

function buildExpenseDocPayload(
  uid: string,
  expense: Omit<Expense, 'id' | 'createdAt'>
): Record<string, unknown> {
  const safeAmount = Math.min(
    Math.max(0.01, Math.round(Number(expense.amount) * 100) / 100),
    MAX_AMOUNT
  );
  const safeTitle = clampString(expense.title, MAX_TITLE_LENGTH) || 'Expense';
  const safeCategory: CategoryType = VALID_CATEGORY_SET.has(expense.category)
    ? expense.category
    : 'Other';
  const safeMethod: PaymentMethod = VALID_PAYMENT_METHOD_SET.has(expense.paymentMethod)
    ? expense.paymentMethod
    : 'UPI';
  const safeDate = DATE_REGEX.test(expense.date)
    ? expense.date
    : format(new Date(), 'yyyy-MM-dd');

  const payload: Record<string, unknown> = {
    ownerId: uid,
    amount: safeAmount,
    title: safeTitle,
    category: safeCategory,
    paymentMethod: safeMethod,
    date: safeDate,
  };

  const trimmedNote = expense.note ? clampString(expense.note, MAX_NOTE_LENGTH) : '';
  if (trimmedNote) {
    payload.note = trimmedNote;
  }

  return payload;
}

export function useBudgetStore(
  uid: string | null,
  authReady: boolean,
  profileReady: boolean,
  isDarkMode: boolean,
  setIsDarkMode: (next: boolean) => void
) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [budget, setBudgetState] = useState<Budget>(DEFAULT_BUDGET);
  const [dataLoading, setDataLoading] = useState(false);

  const budgetDocExistsRef = useRef(false);
  const budgetSaveTimerRef = useRef<number | null>(null);
  const expensesRef = useRef<Expense[]>([]);
  const latestBudgetRef = useRef<Budget>(DEFAULT_BUDGET);
  const darkModeRef = useRef(isDarkMode);

  expensesRef.current = expenses;
  latestBudgetRef.current = budget;
  darkModeRef.current = isDarkMode;

  // Clear local state immediately whenever the user logs out or switches accounts
  useEffect(() => {
    if (!uid) {
      if (budgetSaveTimerRef.current) {
        window.clearTimeout(budgetSaveTimerRef.current);
        budgetSaveTimerRef.current = null;
      }
      setExpenses([]);
      setBudgetState(DEFAULT_BUDGET);
      budgetDocExistsRef.current = false;
      setDataLoading(false);
    }
  }, [uid]);

  // Real-time listeners for authenticated user's private Firestore data
  useEffect(() => {
    if (!authReady || !uid || !profileReady) return;

    let expensesReady = false;
    let budgetReady = false;
    setDataLoading(true);

    const markReady = () => {
      if (expensesReady && budgetReady) {
        setDataLoading(false);
      }
    };

    const expensesPath = `users/${uid}/expenses`;
    const expensesQuery = query(
      collection(db, 'users', uid, 'expenses'),
      where('ownerId', '==', uid),
      limit(MAX_EXPENSES_LIMIT)
    );

    const unsubscribeExpenses = onSnapshot(
      expensesQuery,
      (snapshot) => {
        const items: Expense[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const category = VALID_CATEGORY_SET.has(String(data.category))
            ? (String(data.category) as CategoryType)
            : 'Other';
          const paymentMethod = VALID_PAYMENT_METHOD_SET.has(String(data.paymentMethod))
            ? (String(data.paymentMethod) as PaymentMethod)
            : 'UPI';
          return {
            id: docSnap.id,
            amount: Number(data.amount) || 0,
            title: String(data.title || 'Untitled'),
            category,
            paymentMethod,
            date: typeof data.date === 'string' && DATE_REGEX.test(data.date)
              ? data.date
              : format(new Date(), 'yyyy-MM-dd'),
            note: typeof data.note === 'string' && data.note.length > 0 ? data.note : undefined,
            createdAt: toIsoString(data.createdAt),
          };
        });

        items.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
        setExpenses(items);
        expensesReady = true;
        markReady();
      },
      (error) => {
        setDataLoading(false);
        handleFirestoreError(error, OperationType.LIST, expensesPath);
      }
    );

    const budgetPath = `users/${uid}/preferences/budget`;
    const budgetRef = doc(db, 'users', uid, 'preferences', 'budget');

    const unsubscribeBudget = onSnapshot(
      budgetRef,
      (docSnap) => {
        if (docSnap.exists()) {
          budgetDocExistsRef.current = true;
          const data = docSnap.data();
          setBudgetState(
            sanitizeBudget({
              monthlyLimit: typeof data.monthlyLimit === 'number' ? data.monthlyLimit : DEFAULT_BUDGET.monthlyLimit,
              currency: typeof data.currency === 'string' ? data.currency : DEFAULT_BUDGET.currency,
              holderName: typeof data.holderName === 'string' ? data.holderName : DEFAULT_BUDGET.holderName,
            })
          );
          if (typeof data.darkMode === 'boolean') {
            setIsDarkMode(data.darkMode);
          }
        } else {
          budgetDocExistsRef.current = false;
          setBudgetState(DEFAULT_BUDGET);
        }
        budgetReady = true;
        markReady();
      },
      (error) => {
        setDataLoading(false);
        handleFirestoreError(error, OperationType.GET, budgetPath);
      }
    );

    return () => {
      unsubscribeExpenses();
      unsubscribeBudget();
      if (budgetSaveTimerRef.current) {
        window.clearTimeout(budgetSaveTimerRef.current);
        budgetSaveTimerRef.current = null;
      }
    };
  }, [authReady, uid, profileReady, setIsDarkMode]);

  const persistBudgetToCloud = useCallback(
    async (nextBudget: Budget, nextDarkMode: boolean) => {
      if (!uid) return;
      const sanitized = sanitizeBudget(nextBudget);
      const budgetPath = `users/${uid}/preferences/budget`;
      const budgetRef = doc(db, 'users', uid, 'preferences', 'budget');

      try {
        if (budgetDocExistsRef.current) {
          await updateDoc(budgetRef, {
            monthlyLimit: sanitized.monthlyLimit,
            currency: sanitized.currency,
            holderName: sanitized.holderName,
            darkMode: nextDarkMode,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(budgetRef, {
            ownerId: uid,
            monthlyLimit: sanitized.monthlyLimit,
            currency: sanitized.currency,
            holderName: sanitized.holderName,
            darkMode: nextDarkMode,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          budgetDocExistsRef.current = true;
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, budgetPath);
      }
    },
    [uid]
  );

  // Debounced budget save to avoid excessive Firestore writes during slider drags or typing
  const setBudget = useCallback(
    (nextBudget: Budget) => {
      const sanitized = sanitizeBudget(nextBudget);
      setBudgetState(sanitized);
      latestBudgetRef.current = sanitized;

      if (!uid) return;
      if (budgetSaveTimerRef.current) {
        window.clearTimeout(budgetSaveTimerRef.current);
      }
      budgetSaveTimerRef.current = window.setTimeout(() => {
        void persistBudgetToCloud(sanitized, darkModeRef.current);
      }, 650);
    },
    [uid, persistBudgetToCloud]
  );

  const toggleDarkMode = useCallback(
    (next: boolean) => {
      setIsDarkMode(next);
      if (!uid) return;
      void persistBudgetToCloud(latestBudgetRef.current, next);
    },
    [uid, setIsDarkMode, persistBudgetToCloud]
  );

  const addExpense = useCallback(
    async (expense: Omit<Expense, 'id' | 'createdAt'>) => {
      if (!uid) return undefined;
      const id = generateExpenseId();
      const docPath = `users/${uid}/expenses/${id}`;
      const payload = buildExpenseDocPayload(uid, expense);

      try {
        await setDoc(doc(db, 'users', uid, 'expenses', id), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return { ...expense, id, createdAt: new Date().toISOString() };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, docPath);
      }
    },
    [uid]
  );

  const updateExpense = useCallback(
    async (id: string, updates: Partial<Expense>) => {
      if (!uid) return;
      const existingItem = expensesRef.current.find((e) => e.id === id);
      const merged: Omit<Expense, 'id' | 'createdAt'> = {
        amount: updates.amount ?? existingItem?.amount ?? 0,
        title: updates.title ?? existingItem?.title ?? 'Expense',
        category: updates.category ?? existingItem?.category ?? 'Other',
        paymentMethod: updates.paymentMethod ?? existingItem?.paymentMethod ?? 'UPI',
        date: updates.date ?? existingItem?.date ?? format(new Date(), 'yyyy-MM-dd'),
        note: updates.note !== undefined ? updates.note : existingItem?.note,
      };
      const payload = buildExpenseDocPayload(uid, merged);
      const docPath = `users/${uid}/expenses/${id}`;

      const updateData: Record<string, unknown> = {
        amount: payload.amount,
        title: payload.title,
        category: payload.category,
        paymentMethod: payload.paymentMethod,
        date: payload.date,
        updatedAt: serverTimestamp(),
      };

      if ('note' in payload) {
        updateData.note = payload.note;
      } else {
        updateData.note = deleteField();
      }

      try {
        await updateDoc(doc(db, 'users', uid, 'expenses', id), updateData);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, docPath);
      }
    },
    [uid]
  );

  const deleteExpense = useCallback(
    async (id: string): Promise<Expense | undefined> => {
      if (!uid) return undefined;
      const removed = expensesRef.current.find((e) => e.id === id);
      const docPath = `users/${uid}/expenses/${id}`;

      try {
        await deleteDoc(doc(db, 'users', uid, 'expenses', id));
        return removed;
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, docPath);
      }
    },
    [uid]
  );

  const restoreExpense = useCallback(
    async (expense: Expense) => {
      if (!uid) return;
      const safeId = sanitizeId(expense.id);
      const docPath = `users/${uid}/expenses/${safeId}`;
      const payload = buildExpenseDocPayload(uid, expense);

      try {
        await setDoc(doc(db, 'users', uid, 'expenses', safeId), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, docPath);
      }
    },
    [uid]
  );

  const clearAllExpenses = useCallback(async () => {
    if (!uid) return;
    const current = [...expensesRef.current];
    if (current.length === 0) return;

    const basePath = `users/${uid}/expenses`;
    try {
      const chunkSize = 400;
      for (let i = 0; i < current.length; i += chunkSize) {
        const batch = writeBatch(db);
        current.slice(i, i + chunkSize).forEach((item) => {
          batch.delete(doc(db, 'users', uid, 'expenses', item.id));
        });
        await batch.commit();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, basePath);
    }
  }, [uid]);

  const restoreSampleData = useCallback(async () => {
    if (!uid) return;
    const samples = createSampleData();
    const basePath = `users/${uid}/expenses`;

    try {
      const batch = writeBatch(db);
      samples.forEach((sample) => {
        const payload = buildExpenseDocPayload(uid, sample);
        batch.set(doc(db, 'users', uid, 'expenses', sample.id), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, basePath);
    }
  }, [uid]);

  const importExpenses = useCallback(
    async (rawData: unknown): Promise<{ imported: number; error?: string }> => {
      if (!uid) {
        return { imported: 0, error: 'You must be signed in to import expenses.' };
      }
      if (!Array.isArray(rawData)) {
        return { imported: 0, error: 'Backup file must contain a JSON array of expenses.' };
      }

      const existingIds = new Set(expensesRef.current.map((e) => e.id));
      const sanitized: Array<{ id: string; payload: Record<string, unknown> }> = [];

      for (const item of rawData) {
        if (!item || typeof item !== 'object') continue;
        const candidate = item as Record<string, unknown>;
        const amount = Number(candidate.amount);
        const title = typeof candidate.title === 'string' ? clampString(candidate.title, MAX_TITLE_LENGTH) : '';
        if (!title || !Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT) continue;

        const id =
          typeof candidate.id === 'string' && candidate.id.trim()
            ? sanitizeId(candidate.id)
            : generateExpenseId();

        if (existingIds.has(id) || sanitized.some((s) => s.id === id)) continue;

        const category: CategoryType = VALID_CATEGORY_SET.has(String(candidate.category))
          ? (String(candidate.category) as CategoryType)
          : 'Other';
        const paymentMethod: PaymentMethod = VALID_PAYMENT_METHOD_SET.has(String(candidate.paymentMethod))
          ? (String(candidate.paymentMethod) as PaymentMethod)
          : 'UPI';
        const date =
          typeof candidate.date === 'string' && DATE_REGEX.test(candidate.date)
            ? candidate.date
            : format(new Date(), 'yyyy-MM-dd');
        const note = typeof candidate.note === 'string' ? candidate.note : undefined;

        sanitized.push({
          id,
          payload: buildExpenseDocPayload(uid, {
            amount,
            title,
            category,
            paymentMethod,
            date,
            note,
          }),
        });
      }

      if (sanitized.length === 0) {
        return { imported: 0, error: 'No new valid expense entries were found in this file.' };
      }

      const basePath = `users/${uid}/expenses`;
      try {
        const chunkSize = 400;
        for (let i = 0; i < sanitized.length; i += chunkSize) {
          const batch = writeBatch(db);
          sanitized.slice(i, i + chunkSize).forEach(({ id, payload }) => {
            batch.set(doc(db, 'users', uid, 'expenses', id), {
              ...payload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });
          await batch.commit();
        }
        return { imported: sanitized.length };
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, basePath);
      }
    },
    [uid]
  );

  return {
    expenses,
    budget,
    dataLoading,
    setBudget,
    toggleDarkMode,
    addExpense,
    deleteExpense,
    restoreExpense,
    updateExpense,
    clearAllExpenses,
    restoreSampleData,
    importExpenses,
  };
}
