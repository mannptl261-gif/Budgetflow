/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Wallet,
  Phone,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Loader2,
  AlertCircle,
  Sun,
  Moon,
  RefreshCw,
} from 'lucide-react';
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  type ConfirmationResult,
} from 'firebase/auth';
import { auth, formatAuthError } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { cn } from '../lib/utils';

interface LoginScreenProps {
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}

const COUNTRY_CODES = [
  { code: '+91', label: 'IN (+91)', flag: '🇮🇳' },
  { code: '+1', label: 'US (+1)', flag: '🇺🇸' },
  { code: '+44', label: 'UK (+44)', flag: '🇬🇧' },
  { code: '+61', label: 'AU (+61)', flag: '🇦🇺' },
  { code: '+971', label: 'AE (+971)', flag: '🇦🇪' },
  { code: '+65', label: 'SG (+65)', flag: '🇸🇬' },
  { code: '+49', label: 'DE (+49)', flag: '🇩🇪' },
  { code: '+33', label: 'FR (+33)', flag: '🇫🇷' },
  { code: '+81', label: 'JP (+81)', flag: '🇯🇵' },
  { code: '+86', label: 'CN (+86)', flag: '🇨🇳' },
];

type AuthStep = 'phone' | 'otp';

export function LoginScreen({ isDarkMode, onToggleDarkMode }: LoginScreenProps) {
  const { signInWithGoogle } = useAuth();

  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<AuthStep>('phone');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);

  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  const recaptchaContainerRef = useRef<HTMLDivElement | null>(null);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);
  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Clean up invisible reCAPTCHA on unmount
  useEffect(() => {
    return () => {
      if (recaptchaVerifierRef.current) {
        try {
          recaptchaVerifierRef.current.clear();
        } catch {
          // Ignore cleanup errors
        }
        recaptchaVerifierRef.current = null;
      }
    };
  }, []);

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const resetRecaptcha = () => {
    if (recaptchaVerifierRef.current) {
      try {
        recaptchaVerifierRef.current.clear();
      } catch {
        // Ignore clear errors
      }
      recaptchaVerifierRef.current = null;
    }
    if (recaptchaContainerRef.current) {
      recaptchaContainerRef.current.innerHTML = '';
    }
  };

  const getOrCreateRecaptcha = (): RecaptchaVerifier => {
    if (recaptchaVerifierRef.current) {
      return recaptchaVerifierRef.current;
    }
    const container = recaptchaContainerRef.current;
    if (!container) {
      throw new Error('Security verifier container is not ready. Please try again.');
    }

    const verifier = new RecaptchaVerifier(auth, container, {
      size: 'invisible',
      callback: () => {
        // reCAPTCHA solved automatically
      },
      'expired-callback': () => {
        resetRecaptcha();
        setError('Security verification expired. Please try sending the OTP again.');
      },
    });
    recaptchaVerifierRef.current = verifier;
    return verifier;
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setIsGoogleLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);

    const digitsOnly = phoneNumber.replace(/\D/g, '');
    if (digitsOnly.length < 6 || digitsOnly.length > 15) {
      setError('Please enter a valid phone number (6–15 digits).');
      return;
    }

    const fullNumber = `${countryCode}${digitsOnly}`;
    setIsSendingOtp(true);

    try {
      const verifier = getOrCreateRecaptcha();
      const result = await signInWithPhoneNumber(auth, fullNumber, verifier);
      setConfirmationResult(result);
      setOtp('');
      setStep('otp');
      setResendCooldown(30);
      window.setTimeout(() => otpInputRefs.current[0]?.focus(), 100);
    } catch (err) {
      resetRecaptcha();
      setError(formatAuthError(err));
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanedOtp = otp.replace(/\D/g, '');
    if (cleanedOtp.length !== 6) {
      setError('Please enter the complete 6-digit verification code.');
      return;
    }
    if (!confirmationResult) {
      setError('Verification session expired. Please request a new OTP.');
      setStep('phone');
      return;
    }

    setIsVerifyingOtp(true);
    try {
      await confirmationResult.confirm(cleanedOtp);
      // AuthContext listener handles transition to dashboard
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleOtpDigitChange = (index: number, rawValue: string) => {
    setError(null);
    const digits = rawValue.replace(/\D/g, '');

    if (!digits) {
      const chars = otp.padEnd(6, ' ').split('');
      chars[index] = ' ';
      setOtp(chars.join('').replace(/\s+$/g, '').replace(/ /g, ''));
      return;
    }

    // Handle full paste of 6 digits into a single cell
    if (digits.length > 1) {
      const sliced = digits.slice(0, 6);
      setOtp(sliced);
      const focusIdx = Math.min(sliced.length, 5);
      otpInputRefs.current[focusIdx]?.focus();
      return;
    }

    const padded = Array.from({ length: 6 }, (_, i) => otp[i] || '');
    padded[index] = digits[0];
    setOtp(padded.join(''));

    if (index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    setError(null);
    setOtp(pasted);
    otpInputRefs.current[Math.min(pasted.length - 1, 5)]?.focus();
  };

  const isBusy = isGoogleLoading || isSendingOtp || isVerifyingOtp;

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

      {/* Main Login Card */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-[420px] rounded-3xl bg-white/95 dark:bg-[#12151E]/95 backdrop-blur-xl border border-slate-200/80 dark:border-white/[0.08] shadow-xl p-7 sm:p-8 space-y-6"
      >
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-indigo-600/25">
            <Wallet size={24} strokeWidth={2.2} />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Welcome to BudgetFlow
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Sign in to access your private cloud budget and expenses.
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

        {/* Option A: Google Sign-In */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={isBusy}
          className="w-full h-12 px-4 rounded-xl bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] disabled:opacity-60 disabled:cursor-not-allowed border border-slate-200 dark:border-white/[0.12] text-sm font-semibold text-slate-800 dark:text-white shadow-xs flex items-center justify-center gap-3 transition-all cursor-pointer"
        >
          {isGoogleLoading ? (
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
          <span>{isGoogleLoading ? 'Signing in...' : 'Continue with Google'}</span>
        </button>

        {/* Divider */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-slate-200 dark:bg-white/[0.08]" />
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
            or with phone
          </span>
          <div className="flex-1 h-px bg-slate-200 dark:bg-white/[0.08]" />
        </div>

        {/* Option B: Phone Number + OTP Flow */}
        <AnimatePresence mode="wait">
          {step === 'phone' ? (
            <motion.form
              key="phone-step"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.16 }}
              onSubmit={handleSendOtp}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="login-phone-input"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Continue with Phone Number
                </label>
                <div className="flex gap-2">
                  <select
                    aria-label="Country code"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    disabled={isBusy}
                    className="h-12 px-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.1] text-sm font-medium text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none cursor-pointer shrink-0"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option
                        key={c.code}
                        value={c.code}
                        className="bg-white dark:bg-slate-900"
                      >
                        {c.flag} {c.code}
                      </option>
                    ))}
                  </select>

                  <div className="relative flex-1 min-w-0">
                    <Phone
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                    <input
                      id="login-phone-input"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      value={phoneNumber}
                      onChange={(e) => {
                        setPhoneNumber(e.target.value);
                        if (error) setError(null);
                      }}
                      disabled={isBusy}
                      placeholder="98765 43210"
                      className="w-full h-12 pl-10 pr-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.1] text-sm font-mono font-medium tabular-nums text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="w-full h-12 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-sm shadow-indigo-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {isSendingOtp ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Sending OTP...
                  </>
                ) : (
                  <>
                    Send OTP
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </motion.form>
          ) : (
            <motion.form
              key="otp-step"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.16 }}
              onSubmit={handleVerifyOtp}
              className="space-y-4"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">
                  Code sent to{' '}
                  <strong className="font-mono text-slate-800 dark:text-slate-100">
                    {countryCode} {phoneNumber.replace(/\D/g, '')}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setStep('phone');
                    setOtp('');
                    setError(null);
                  }}
                  disabled={isBusy}
                  className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline font-medium cursor-pointer"
                >
                  <ArrowLeft size={12} />
                  Change
                </button>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="otp-digit-0"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Enter 6-digit OTP
                </label>
                <div className="grid grid-cols-6 gap-2">
                  {Array.from({ length: 6 }, (_, index) => (
                    <input
                      key={index}
                      id={`otp-digit-${index}`}
                      ref={(el) => {
                        otpInputRefs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={index === 0 ? 'one-time-code' : 'off'}
                      maxLength={6}
                      value={otp[index] || ''}
                      onChange={(e) => handleOtpDigitChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      onPaste={handleOtpPaste}
                      disabled={isBusy}
                      aria-label={`OTP digit ${index + 1}`}
                      className={cn(
                        'w-full h-12 text-center rounded-xl font-mono text-lg font-bold tabular-nums bg-slate-50 dark:bg-white/[0.04] border text-slate-900 dark:text-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all',
                        otp[index]
                          ? 'border-indigo-500/60 dark:border-indigo-400/50'
                          : 'border-slate-200 dark:border-white/[0.1]'
                      )}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={isBusy || otp.replace(/\D/g, '').length !== 6}
                className="w-full h-12 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-sm shadow-indigo-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {isVerifyingOtp ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    <ShieldCheck size={17} />
                    Verify &amp; Login
                  </>
                )}
              </button>

              <div className="text-center">
                <button
                  type="button"
                  disabled={resendCooldown > 0 || isBusy}
                  onClick={() => void handleSendOtp()}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <RefreshCw size={12} className={isSendingOtp ? 'animate-spin' : ''} />
                  {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : 'Resend OTP'}
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Invisible reCAPTCHA container */}
        <div ref={recaptchaContainerRef} id="recaptcha-container" />

        {/* Privacy note */}
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 pt-1">
          <ShieldCheck size={13} className="text-emerald-500 shrink-0" />
          <span>Your data is synced privately to your account only.</span>
        </div>
      </motion.div>
    </div>
  );
}
