/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Wallet,
  ShieldCheck,
  Loader2,
  AlertCircle,
  Sun,
  Moon,
} from 'lucide-react';
import { formatAuthError } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';

interface LoginScreenProps {
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}

export function LoginScreen({ isDarkMode, onToggleDarkMode }: LoginScreenProps) {
  const { signInWithGoogle } = useAuth();

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setError(null);
    setIsLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex flex-col items-center justify-center bg-[#F7F8FA] dark:bg-[#0B0D12] text-slate-900 dark:text-slate-100 px-4 py-10 overflow-hidden">
      {/* Subtle Ambient Background Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-24 w-[420px] h-[420px] rounded-full bg-indigo-500/15 dark:bg-indigo-600/20 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-24 w-[380px] h-[380px] rounded-full bg-emerald-500/10 dark:bg-emerald-600/15 blur-[110px]"
      />

      {/* Theme Toggle */}
      <button
        type="button"
        onClick={onToggleDarkMode}
        aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
        className="fixed top-4 right-4 z-20 w-10 h-10 rounded-xl bg-white/80 dark:bg-[#12151E]/80 backdrop-blur-md border border-slate-200/80 dark:border-white/[0.08] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-[#1A1F2E] transition-colors cursor-pointer shadow-sm"
      >
        {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      {/* Centered Login Card */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-[400px] rounded-3xl bg-white/95 dark:bg-[#12151E]/95 backdrop-blur-xl border border-slate-200/80 dark:border-white/[0.08] shadow-xl p-8 space-y-6"
      >
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-indigo-600/25">
            <Wallet size={24} strokeWidth={2.2} />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Welcome to BudgetFlow
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Sign in with Google to access your private cloud budget and expenses.
            </p>
          </div>
        </div>

        {/* Inline Error Alert */}
        <AnimatePresence initial={false}>
          {error && (
            <motion.div
              key="auth-error"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              role="alert"
              className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 text-xs font-medium text-rose-700 dark:text-rose-300 leading-relaxed"
            >
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Single Prominent Google Sign-In Button */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={isLoading}
          className="w-full h-12 px-5 rounded-xl bg-white dark:bg-white/[0.05] hover:bg-slate-50 dark:hover:bg-white/[0.1] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed border border-slate-200 dark:border-white/[0.12] text-sm font-semibold text-slate-800 dark:text-white shadow-sm flex items-center justify-center gap-3 transition-all cursor-pointer"
        >
          {isLoading ? (
            <Loader2 size={18} className="animate-spin text-indigo-600 dark:text-indigo-400" />
          ) : (
            <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
          )}
          <span>{isLoading ? 'Signing in...' : 'Continue with Google'}</span>
        </button>

        {/* Privacy note */}
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 pt-1">
          <ShieldCheck size={13} className="text-emerald-500 shrink-0" />
          <span>Your data is synced privately to your Google account.</span>
        </div>
      </motion.div>
    </div>
  );
}
