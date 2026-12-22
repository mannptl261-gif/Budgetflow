/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, isToday, isYesterday, parseISO, isValid } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const CURRENCY_LOCALES: Record<string, string> = {
  '₹': 'en-IN',
  '$': 'en-US',
  '€': 'de-DE',
  '£': 'en-GB',
  '¥': 'ja-JP',
};

export function formatCurrency(amount: number, currency = '₹'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const isNegative = safeAmount < 0;
  const absAmount = Math.abs(safeAmount);
  const locale = CURRENCY_LOCALES[currency] || 'en-US';
  const hasDecimals = absAmount % 1 !== 0;

  const formatted = absAmount.toLocaleString(locale, {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  });

  return `${isNegative ? '-' : ''}${currency}${formatted}`;
}

export function parseLocalDate(dateStr: string): Date | null {
  if (!dateStr) return null;
  const parsed = parseISO(dateStr);
  return isValid(parsed) ? parsed : null;
}

export function formatRelativeDate(dateStr: string, full = false): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr;
  if (isToday(parsed)) return 'Today';
  if (isYesterday(parsed)) return 'Yesterday';
  return format(parsed, full ? 'MMMM d, yyyy' : 'MMM d, yyyy');
}
