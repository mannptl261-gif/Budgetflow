/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CategoryType, PaymentMethod } from '../types';

export const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const MAX_UID_LENGTH = 128;
export const MAX_DISPLAY_NAME_LENGTH = 100;
export const MAX_EMAIL_LENGTH = 254;
export const MAX_PHONE_LENGTH = 32;
export const MAX_PHOTO_URL_LENGTH = 2048;

export const MAX_HOLDER_NAME_LENGTH = 64;
export const MAX_MONTHLY_LIMIT = 100000000;

export const MAX_TITLE_LENGTH = 120;
export const MAX_NOTE_LENGTH = 500;
export const MAX_AMOUNT = 100000000;
export const MAX_EXPENSES_LIMIT = 500;

export const VALID_CURRENCY_SYMBOLS = ['₹', '$', '€', '£', '¥'] as const;

export const VALID_CATEGORY_LIST: readonly CategoryType[] = [
  'Food',
  'Shopping',
  'Clothes',
  'Transport',
  'Recharge',
  'Entertainment',
  'Bills',
  'Travel',
  'Education',
  'Other',
];

export const VALID_PAYMENT_METHOD_LIST: readonly PaymentMethod[] = [
  'UPI',
  'Cash',
  'Debit Card',
  'Credit Card',
  'Bank Transfer',
];

export const VALID_CATEGORY_SET = new Set<string>(VALID_CATEGORY_LIST);
export const VALID_PAYMENT_METHOD_SET = new Set<string>(VALID_PAYMENT_METHOD_LIST);
export const VALID_CURRENCY_SET = new Set<string>(VALID_CURRENCY_SYMBOLS);

export function clampString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, MAX_UID_LENGTH);
  if (cleaned.length > 0) return cleaned;
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
