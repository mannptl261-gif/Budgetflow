/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User as UserIcon } from 'lucide-react';
import { cn } from '../lib/utils';

interface UserAvatarProps {
  name?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  photoURL?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function getUserDisplayInfo(
  name?: string | null,
  email?: string | null,
  phoneNumber?: string | null
) {
  const trimmedName = name?.trim() || '';
  const trimmedEmail = email?.trim() || '';
  const trimmedPhone = phoneNumber?.trim() || '';

  const primary = trimmedName || trimmedEmail || trimmedPhone || 'Account';
  const secondary = trimmedName ? trimmedEmail || trimmedPhone : trimmedPhone && trimmedEmail ? trimmedPhone : '';

  const initials = trimmedName
    ? trimmedName
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() || '')
        .join('')
    : trimmedEmail
      ? trimmedEmail[0]?.toUpperCase() || ''
      : '';

  return { primary, secondary, initials };
}

export function UserAvatar({
  name,
  email,
  phoneNumber,
  photoURL,
  size = 'sm',
  className,
}: UserAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const { initials } = getUserDisplayInfo(name, email, phoneNumber);

  const sizeClass =
    size === 'lg'
      ? 'w-11 h-11 text-sm'
      : size === 'md'
        ? 'w-9 h-9 text-xs'
        : 'w-8 h-8 text-[11px]';

  if (photoURL && !imgFailed) {
    return (
      <img
        src={photoURL}
        alt={name || email || phoneNumber || 'User profile'}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={cn(
          'rounded-full object-cover border border-slate-200 dark:border-white/15 shrink-0',
          sizeClass,
          className
        )}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={cn(
        'rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-400/25 font-bold flex items-center justify-center shrink-0',
        sizeClass,
        className
      )}
    >
      {initials || <UserIcon size={size === 'lg' ? 18 : 14} />}
    </div>
  );
}
