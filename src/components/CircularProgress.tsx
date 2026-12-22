/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useId } from 'react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

interface CircularProgressProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export function CircularProgress({
  percentage,
  size = 148,
  strokeWidth = 10,
  className,
}: CircularProgressProps) {
  const gradientId = useId();
  const safePercent = Number.isFinite(percentage) ? Math.max(0, percentage) : 0;
  const clampedPercent = Math.min(safePercent, 100);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clampedPercent / 100) * circumference;

  const status =
    safePercent > 100
      ? {
          label: 'Over budget',
          start: '#f43f5e',
          end: '#e11d48',
          textClass: 'text-rose-600 dark:text-rose-400',
        }
      : safePercent >= 85
        ? {
            label: 'Near limit',
            start: '#f59e0b',
            end: '#ef4444',
            textClass: 'text-rose-600 dark:text-rose-400',
          }
        : safePercent >= 60
          ? {
              label: 'Steady pace',
              start: '#6366f1',
              end: '#f59e0b',
              textClass: 'text-amber-600 dark:text-amber-400',
            }
          : {
              label: 'On track',
              start: '#10b981',
              end: '#059669',
              textClass: 'text-emerald-600 dark:text-emerald-400',
            };

  const isCompact = size < 130;

  return (
    <div
      className={cn('relative flex items-center justify-center shrink-0', className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Budget used: ${Math.round(safePercent)}%, status ${status.label}`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={status.start} />
            <stop offset="100%" stopColor={status.end} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="transparent"
          className="text-slate-200/80 dark:text-white/[0.07]"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={`url(#${gradientId})`}
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          strokeLinecap="round"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
        <span
          className={cn(
            'font-mono font-bold tabular-nums tracking-tight text-slate-900 dark:text-white leading-none',
            isCompact ? 'text-xl' : 'text-3xl'
          )}
        >
          {Math.round(safePercent)}%
        </span>
        <span
          className={cn(
            'font-medium mt-1 leading-tight',
            isCompact ? 'text-[11px]' : 'text-xs',
            status.textClass
          )}
        >
          {status.label}
        </span>
      </div>
    </div>
  );
}
