/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { Trash2, Pencil } from 'lucide-react';
import { Expense, CATEGORIES } from '../types';
import { formatCurrency, formatRelativeDate, cn } from '../lib/utils';

interface TransactionItemProps {
  key?: React.Key;
  expense: Expense;
  onDelete: (id: string) => void;
  onEdit?: (expense: Expense) => void;
  index: number;
  currencySymbol?: string;
  hideDate?: boolean;
}

export function TransactionItem({
  expense,
  onDelete,
  onEdit,
  index,
  currencySymbol = '₹',
  hideDate = false,
}: TransactionItemProps) {
  const categoryMeta = CATEGORIES[expense.category] || CATEGORIES.Other;
  const Icon = categoryMeta.icon;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.2) }}
      className="group flex items-center gap-3.5 px-4 py-3.5 rounded-2xl bg-white dark:bg-[#12151E] border border-slate-200/80 dark:border-white/[0.07] hover:border-slate-300 dark:hover:border-white/[0.14] transition-colors duration-150"
    >
      {/* Category Icon */}
      <div
        className={cn(
          'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105',
          categoryMeta.bg
        )}
      >
        <Icon size={18} strokeWidth={2} />
      </div>

      {/* Main Content */}
      <button
        type="button"
        onClick={() => onEdit?.(expense)}
        className="flex-1 min-w-0 text-left cursor-pointer focus-visible:rounded-lg"
      >
        <div className="flex items-center gap-2">
          <h4 className="font-semibold text-[15px] text-slate-900 dark:text-slate-100 truncate leading-snug">
            {expense.title}
          </h4>
        </div>

        <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          <span>{expense.category}</span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
          <span>{expense.paymentMethod}</span>
          {!hideDate && (
            <>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
              <span>{formatRelativeDate(expense.date)}</span>
            </>
          )}
        </div>

        {expense.note && (
          <p className="text-xs text-slate-400 dark:text-slate-500 truncate mt-1">
            {expense.note}
          </p>
        )}
      </button>

      {/* Right Column: Amount & Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="text-right">
          <span className="font-mono font-semibold text-sm sm:text-[15px] tabular-nums text-slate-900 dark:text-white block">
            -{formatCurrency(expense.amount, currencySymbol)}
          </span>
        </div>

        <div className="flex items-center gap-1 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity duration-150">
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(expense)}
              aria-label={`Edit ${expense.title}`}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition-colors cursor-pointer"
            >
              <Pencil size={15} />
            </button>
          )}
          <button
            type="button"
            onClick={() => onDelete(expense.id)}
            aria-label={`Delete ${expense.title}`}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
