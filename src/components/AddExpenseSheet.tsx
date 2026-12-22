/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Plus, Save } from 'lucide-react';
import { format } from 'date-fns';
import {
  CATEGORIES,
  PAYMENT_METHODS,
  CategoryType,
  PaymentMethod,
  Expense,
} from '../types';
import { cn } from '../lib/utils';

interface AddExpenseSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (expense: Omit<Expense, 'id' | 'createdAt'>) => void;
  expenseToEdit?: Expense | null;
  onUpdate?: (id: string, updates: Partial<Expense>) => void;
  currencySymbol?: string;
}

const QUICK_AMOUNTS = [100, 250, 500, 1000, 2000];

export function AddExpenseSheet({
  isOpen,
  onClose,
  onAdd,
  expenseToEdit,
  onUpdate,
  currencySymbol = '₹',
}: AddExpenseSheetProps) {
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CategoryType>('Food');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [date, setDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (expenseToEdit) {
      setAmount(expenseToEdit.amount.toString());
      setTitle(expenseToEdit.title);
      setCategory(expenseToEdit.category);
      setPaymentMethod(expenseToEdit.paymentMethod);
      setDate(expenseToEdit.date);
      setNote(expenseToEdit.note || '');
    } else {
      setAmount('');
      setTitle('');
      setCategory('Food');
      setPaymentMethod('UPI');
      setDate(format(new Date(), 'yyyy-MM-dd'));
      setNote('');
    }
  }, [expenseToEdit, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Please enter a valid amount greater than zero.');
      return;
    }

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Please enter a short description for this expense.');
      return;
    }

    const payload: Omit<Expense, 'id' | 'createdAt'> = {
      amount: Math.round(numericAmount * 100) / 100,
      title: trimmedTitle,
      category,
      paymentMethod,
      date: date || format(new Date(), 'yyyy-MM-dd'),
      note: note.trim() || undefined,
    };

    if (expenseToEdit && onUpdate) {
      onUpdate(expenseToEdit.id, payload);
    } else {
      onAdd(payload);
    }

    onClose();
  };

  const handleQuickAddAmount = (value: number) => {
    const current = parseFloat(amount) || 0;
    setAmount((current + value).toString());
    if (error) setError(null);
  };

  const isEditing = Boolean(expenseToEdit);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="expense-sheet-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/50 dark:bg-black/70 backdrop-blur-sm"
          />

          {/* Sheet / Modal Panel */}
          <motion.div
            initial={{ opacity: 0, y: 36 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 36 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full md:max-w-lg bg-white dark:bg-[#12151E] border border-slate-200 dark:border-white/[0.08] rounded-t-3xl md:rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col z-10"
          >
            {/* Mobile drag handle */}
            <div className="pt-3 pb-1 md:hidden">
              <div className="w-10 h-1 bg-slate-300 dark:bg-white/15 rounded-full mx-auto" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-white/[0.06]">
              <div>
                <h2
                  id="expense-sheet-title"
                  className="text-lg font-bold text-slate-900 dark:text-white tracking-tight"
                >
                  {isEditing ? 'Edit Expense' : 'Add Expense'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {isEditing
                    ? 'Update the details for this transaction.'
                    : 'Record a new purchase against your monthly budget.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-5">
              {error && (
                <div
                  role="alert"
                  className="px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-xs font-medium text-rose-700 dark:text-rose-300"
                >
                  {error}
                </div>
              )}

              {/* Amount Entry */}
              <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/[0.07] p-5 text-center space-y-3">
                <label
                  htmlFor="expense-amount"
                  className="block text-xs font-medium text-slate-500 dark:text-slate-400"
                >
                  Amount
                </label>
                <div className="flex items-baseline justify-center gap-1.5">
                  <span className="text-3xl font-bold text-indigo-600 dark:text-indigo-400 select-none">
                    {currencySymbol}
                  </span>
                  <input
                    id="expense-amount"
                    type="number"
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="0"
                    step="any"
                    min="0"
                    autoFocus
                    className="w-44 text-center font-mono text-4xl font-bold tabular-nums bg-transparent border-none outline-none focus:ring-0 text-slate-900 dark:text-white placeholder:text-slate-300 dark:placeholder:text-slate-700"
                  />
                </div>

                {/* Quick Add Presets */}
                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                  {QUICK_AMOUNTS.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => handleQuickAddAmount(val)}
                      className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-white/[0.05] hover:bg-indigo-50 dark:hover:bg-indigo-500/15 border border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 text-xs font-mono font-medium tabular-nums transition-colors cursor-pointer"
                    >
                      +{currencySymbol}
                      {val}
                    </button>
                  ))}
                  {amount && (
                    <button
                      type="button"
                      onClick={() => setAmount('')}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-medium transition-colors cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* Description & Date */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label
                    htmlFor="expense-title"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                  >
                    Description
                  </label>
                  <input
                    id="expense-title"
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="e.g. Trader Joe's groceries"
                    className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.1] text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="expense-date"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                  >
                    Date
                  </label>
                  <input
                    id="expense-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-white dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.1] text-sm font-medium text-slate-900 dark:text-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all cursor-pointer"
                  />
                </div>
              </div>

              {/* Category Grid */}
              <div className="space-y-2">
                <span className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Category
                </span>
                <div className="grid grid-cols-5 gap-2">
                  {(Object.keys(CATEGORIES) as CategoryType[]).map((cat) => {
                    const CatIcon = CATEGORIES[cat].icon;
                    const isSelected = category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className={cn(
                          'flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-xl border text-center transition-all cursor-pointer',
                          isSelected
                            ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                            : 'bg-slate-50/70 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.07] text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-white/20'
                        )}
                      >
                        <CatIcon
                          size={16}
                          style={isSelected ? undefined : { color: CATEGORIES[cat].color }}
                        />
                        <span className="text-[11px] font-medium leading-none truncate max-w-full px-0.5">
                          {cat}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Payment Method Segmented Selector */}
              <div className="space-y-2">
                <span className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Payment Method
                </span>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(PAYMENT_METHODS) as PaymentMethod[]).map((method) => {
                    const MethodIcon = PAYMENT_METHODS[method].icon;
                    const isSelected = paymentMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={cn(
                          'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer whitespace-nowrap',
                          isSelected
                            ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                            : 'bg-white dark:bg-white/[0.04] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/20'
                        )}
                      >
                        <MethodIcon size={14} />
                        {method}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Note */}
              <div className="space-y-1.5">
                <label
                  htmlFor="expense-note"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Note <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <textarea
                  id="expense-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Add receipt details or context..."
                  rows={2}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.1] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all resize-none"
                />
              </div>

              {/* Submit Footer */}
              <div className="flex items-center gap-3 pt-2 pb-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 h-12 rounded-xl border border-slate-200 dark:border-white/[0.1] text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.05] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white font-semibold text-sm shadow-sm shadow-indigo-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  {isEditing ? (
                    <>
                      <Save size={16} />
                      Save Changes
                    </>
                  ) : (
                    <>
                      <Plus size={16} strokeWidth={2.5} />
                      Add Expense
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
