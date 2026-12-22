/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Utensils,
  ShoppingBag,
  Car,
  Zap,
  Smartphone,
  Film,
  Plane,
  GraduationCap,
  Shirt,
  Wallet,
  CreditCard,
  Banknote,
  SmartphoneNfc,
  Landmark,
  type LucideIcon,
} from 'lucide-react';

export type CategoryType =
  | 'Food'
  | 'Shopping'
  | 'Clothes'
  | 'Transport'
  | 'Recharge'
  | 'Entertainment'
  | 'Bills'
  | 'Travel'
  | 'Education'
  | 'Other';

export type PaymentMethod =
  | 'UPI'
  | 'Cash'
  | 'Debit Card'
  | 'Credit Card'
  | 'Bank Transfer';

export type SortOption = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

export interface Expense {
  id: string;
  amount: number;
  title: string;
  category: CategoryType;
  paymentMethod: PaymentMethod;
  date: string;
  note?: string;
  createdAt: string;
}

export interface Budget {
  monthlyLimit: number;
  currency: string;
  holderName?: string;
}

export const CURRENCIES: Array<{ symbol: string; code: string; label: string }> = [
  { symbol: '₹', code: 'INR', label: 'Indian Rupee' },
  { symbol: '$', code: 'USD', label: 'US Dollar' },
  { symbol: '€', code: 'EUR', label: 'Euro' },
  { symbol: '£', code: 'GBP', label: 'British Pound' },
  { symbol: '¥', code: 'JPY', label: 'Japanese Yen' },
];

export const CATEGORIES: Record<
  CategoryType,
  { icon: LucideIcon; color: string; bg: string }
> = {
  Food: { icon: Utensils, color: '#ea580c', bg: 'bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400' },
  Shopping: { icon: ShoppingBag, color: '#db2777', bg: 'bg-pink-50 text-pink-600 dark:bg-pink-500/15 dark:text-pink-400' },
  Clothes: { icon: Shirt, color: '#7c3aed', bg: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400' },
  Transport: { icon: Car, color: '#2563eb', bg: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400' },
  Recharge: { icon: Smartphone, color: '#059669', bg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400' },
  Entertainment: { icon: Film, color: '#e11d48', bg: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400' },
  Bills: { icon: Zap, color: '#d97706', bg: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400' },
  Travel: { icon: Plane, color: '#0891b2', bg: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400' },
  Education: { icon: GraduationCap, color: '#4f46e5', bg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400' },
  Other: { icon: Wallet, color: '#475569', bg: 'bg-slate-100 text-slate-600 dark:bg-slate-500/15 dark:text-slate-400' },
};

export const PAYMENT_METHODS: Record<PaymentMethod, { icon: LucideIcon }> = {
  UPI: { icon: SmartphoneNfc },
  Cash: { icon: Banknote },
  'Debit Card': { icon: CreditCard },
  'Credit Card': { icon: CreditCard },
  'Bank Transfer': { icon: Landmark },
};
