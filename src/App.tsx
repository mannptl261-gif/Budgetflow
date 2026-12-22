/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  LayoutDashboard,
  ReceiptText,
  BarChart3,
  Settings,
  Plus,
  Search,
  Moon,
  Sun,
  Wallet,
  ChevronRight,
  Download,
  Upload,
  Trash2,
  X,
  ArrowUpDown,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  LogOut,
  Loader2,
  CloudOff,
} from 'lucide-react';
import { useBudgetStore } from './hooks/useBudgetStore';
import { useAuth } from './contexts/AuthContext';
import { CircularProgress } from './components/CircularProgress';
import { TransactionItem } from './components/TransactionItem';
import { AddExpenseSheet } from './components/AddExpenseSheet';
import { ReportsView } from './components/ReportsView';
import { ConfirmDialog } from './components/ConfirmDialog';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { LoginScreen } from './components/LoginScreen';
import { UserAvatar, getUserDisplayInfo } from './components/UserAvatar';
import { formatCurrency, formatRelativeDate, cn } from './lib/utils';
import { CATEGORIES, CURRENCIES, CategoryType, Expense, SortOption } from './types';
import { format, getDaysInMonth } from 'date-fns';

type Tab = 'home' | 'expenses' | 'reports' | 'settings';

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'info' | 'error';
  undoExpense?: Expense;
}

const BUDGET_PRESETS = [5000, 10000, 15000, 25000, 50000];

export default function App() {
  const { user, authReady, profileReady, profileError, retryProfileSync, logout } = useAuth();

  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('budgetflow_darkmode');
      if (saved !== null) return saved === 'true';
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('budgetflow_darkmode', String(isDarkMode));
    } catch {
      // Ignore storage quota errors
    }
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const {
    expenses,
    budget,
    dataLoading,
    addExpense,
    deleteExpense,
    restoreExpense,
    updateExpense,
    setBudget,
    toggleDarkMode,
    clearAllExpenses,
    restoreSampleData,
    importExpenses,
  } = useBudgetStore(user?.uid ?? null, authReady, profileReady, isDarkMode, setIsDarkMode);

  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [expenseToEdit, setExpenseToEdit] = useState<Expense | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryType | 'All'>('All');
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');
  const [isClearDialogOpen, setIsClearDialogOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const handleToggleDarkMode = () => {
    toggleDarkMode(!isDarkMode);
  };

  const handleSetDarkMode = (next: boolean) => {
    toggleDarkMode(next);
  };

  const resetUiState = () => {
    setActiveTab('home');
    setIsSheetOpen(false);
    setExpenseToEdit(null);
    setSearchQuery('');
    setSelectedCategory('All');
    setSortBy('date-desc');
    setIsClearDialogOpen(false);
    setToast(null);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      resetUiState();
      await logout();
    } catch {
      showToast('Failed to log out. Please try again.', 'error');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const showToast = (
    message: string,
    tone: ToastState['tone'] = 'info',
    undoExpense?: Expense
  ) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message, tone, undoExpense });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, undoExpense ? 5000 : 3200);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Core financial calculations
  const totalSpent = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount, 0),
    [expenses]
  );

  const remaining = budget.monthlyLimit - totalSpent;
  const rawSpentPercentage =
    budget.monthlyLimit > 0 ? (totalSpent / budget.monthlyLimit) * 100 : totalSpent > 0 ? 100 : 0;

  // Accurate daily pace calculations based on the current calendar month
  const { elapsedDays, daysLeft, dailyAverage, dailyAllowance, isPaceHealthy } = useMemo(() => {
    const now = new Date();
    const totalDays = getDaysInMonth(now);
    const elapsed = Math.max(now.getDate(), 1);
    const left = Math.max(totalDays - now.getDate() + 1, 1);
    const avg = Math.round(totalSpent / elapsed);
    const targetDaily = budget.monthlyLimit > 0 ? Math.round(budget.monthlyLimit / totalDays) : 0;
    const safeRemainingPerDay = remaining > 0 ? Math.round(remaining / left) : 0;

    return {
      elapsedDays: elapsed,
      daysLeft: left,
      dailyAverage: avg,
      dailyAllowance: safeRemainingPerDay,
      isPaceHealthy: targetDaily === 0 ? totalSpent === 0 : avg <= targetDaily,
    };
  }, [totalSpent, budget.monthlyLimit, remaining]);

  const spendHealth = useMemo(() => {
    if (rawSpentPercentage > 100) {
      return {
        label: 'Over budget',
        dotClass: 'bg-rose-400',
        textClass: 'text-rose-300',
      };
    }
    if (rawSpentPercentage >= 85) {
      return {
        label: 'Near limit',
        dotClass: 'bg-amber-400',
        textClass: 'text-amber-300',
      };
    }
    if (rawSpentPercentage >= 60) {
      return {
        label: 'Steady pace',
        dotClass: 'bg-indigo-300',
        textClass: 'text-indigo-200',
      };
    }
    return {
      label: 'On track',
      dotClass: 'bg-emerald-400',
      textClass: 'text-emerald-300',
    };
  }, [rawSpentPercentage]);

  // Top 4 categories for Overview sidebar card
  const topCategories = useMemo(() => {
    if (totalSpent <= 0) return [];
    return (Object.keys(CATEGORIES) as CategoryType[])
      .map((cat) => {
        const value = expenses
          .filter((e) => e.category === cat)
          .reduce((sum, e) => sum + e.amount, 0);
        return { name: cat, value, color: CATEGORIES[cat].color };
      })
      .filter((c) => c.value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 4);
  }, [expenses, totalSpent]);

  // Filtered and sorted ledger expenses
  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = expenses.filter((e) => {
      const matchesCategory = selectedCategory === 'All' || e.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.paymentMethod.toLowerCase().includes(q) ||
        (e.note && e.note.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'date-asc':
          return a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
        case 'amount-desc':
          return b.amount - a.amount;
        case 'amount-asc':
          return a.amount - b.amount;
        case 'date-desc':
        default:
          return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);
      }
    });
  }, [expenses, searchQuery, selectedCategory, sortBy]);

  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + e.amount, 0),
    [filteredExpenses]
  );

  // Group expenses by date only when sorted chronologically
  const groupedExpenses = useMemo(() => {
    if (sortBy === 'amount-desc' || sortBy === 'amount-asc') return null;
    const groups = new Map<string, Expense[]>();
    filteredExpenses.forEach((e) => {
      const list = groups.get(e.date) || [];
      list.push(e);
      groups.set(e.date, list);
    });
    return Array.from(groups.entries());
  }, [filteredExpenses, sortBy]);

  const recentTransactions = useMemo(
    () =>
      [...expenses]
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5),
    [expenses]
  );

  // Action handlers
  const handleAddNewClick = () => {
    setExpenseToEdit(null);
    setIsSheetOpen(true);
  };

  const handleEditClick = (expense: Expense) => {
    setExpenseToEdit(expense);
    setIsSheetOpen(true);
  };

  const handleAddExpense = async (data: Omit<Expense, 'id' | 'createdAt'>) => {
    try {
      await addExpense(data);
      showToast(`Added "${data.title}" (${formatCurrency(data.amount, budget.currency)})`, 'success');
    } catch {
      showToast('Could not save expense to cloud. Please try again.', 'error');
    }
  };

  const handleUpdateExpense = async (id: string, updates: Partial<Expense>) => {
    try {
      await updateExpense(id, updates);
      showToast('Transaction updated', 'success');
    } catch {
      showToast('Could not update transaction. Please try again.', 'error');
    }
  };

  const handleDeleteExpense = async (id: string) => {
    try {
      const removed = await deleteExpense(id);
      if (removed) {
        showToast(`Deleted "${removed.title}"`, 'info', removed);
      }
    } catch {
      showToast('Could not delete transaction. Please try again.', 'error');
    }
  };

  const handleUndoDelete = async () => {
    if (!toast?.undoExpense) return;
    const toRestore = toast.undoExpense;
    setToast(null);
    try {
      await restoreExpense(toRestore);
      showToast('Transaction restored', 'success');
    } catch {
      showToast('Could not restore transaction.', 'error');
    }
  };

  const exportToCSV = () => {
    if (expenses.length === 0) {
      showToast('No transactions available to export.', 'error');
      return;
    }
    const headers = ['ID', 'Title', 'Amount', 'Category', 'Payment Method', 'Date', 'Note', 'Created At'];
    const rows = expenses.map((e) => [
      e.id,
      e.title.replace(/"/g, '""'),
      e.amount,
      e.category,
      e.paymentMethod,
      e.date,
      (e.note || '').replace(/"/g, '""'),
      e.createdAt,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.map((v) => `"${v}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `BudgetFlow_Expenses_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Exported CSV report', 'success');
  };

  const exportToJSON = () => {
    if (expenses.length === 0) {
      showToast('No transactions available to export.', 'error');
      return;
    }
    const blob = new Blob([JSON.stringify(expenses, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `BudgetFlow_Backup_${format(new Date(), 'yyyy-MM-dd')}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Downloaded JSON backup', 'success');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const result = await importExpenses(parsed);
        if (result.error) {
          showToast(result.error, 'error');
        } else {
          showToast(`Imported ${result.imported} ${result.imported === 1 ? 'expense' : 'expenses'}`, 'success');
        }
      } catch {
        showToast('Could not parse JSON file. Please choose a valid BudgetFlow backup.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const navItems: Array<{ id: Tab; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: 'Overview', icon: <LayoutDashboard size={19} /> },
    { id: 'expenses', label: 'Transactions', icon: <ReceiptText size={19} /> },
    { id: 'reports', label: 'Analytics', icon: <BarChart3 size={19} /> },
    { id: 'settings', label: 'Settings', icon: <Settings size={19} /> },
  ];

  const pageMeta: Record<Tab, { title: string; subtitle: string }> = {
    home: {
      title: 'Overview',
      subtitle: format(new Date(), 'MMMM yyyy'),
    },
    expenses: {
      title: 'Transactions',
      subtitle: `${expenses.length} recorded ${expenses.length === 1 ? 'entry' : 'entries'}`,
    },
    reports: {
      title: 'Analytics',
      subtitle: 'Spending trends and category distribution',
    },
    settings: {
      title: 'Settings',
      subtitle: 'Budget target, currency, and data backups',
    },
  };

  const hasActiveFilters = searchQuery.trim().length > 0 || selectedCategory !== 'All';

  // Wait for Firebase Auth session hydration
  if (!authReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F7F8FA] dark:bg-[#0B0D12] text-slate-600 dark:text-slate-300 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-600/25">
          <Wallet size={24} strokeWidth={2.2} />
        </div>
        <div className="flex items-center gap-2 text-sm font-medium">
          <Loader2 size={16} className="animate-spin text-indigo-600 dark:text-indigo-400" />
          <span>Loading BudgetFlow...</span>
        </div>
      </div>
    );
  }

  // Require login before accessing the dashboard
  if (!user) {
    return (
      <LoginScreen
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode((prev) => !prev)}
      />
    );
  }

  const userInfo = getUserDisplayInfo(user.displayName, user.email);

  // Surface profile initialization errors gracefully
  if (profileError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F8FA] dark:bg-[#0B0D12] p-6">
        <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#12151E] border border-slate-200 dark:border-white/[0.08] p-7 text-center shadow-xl space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
            <CloudOff size={22} />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">
              Cloud Sync Unavailable
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              {profileError}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={retryProfileSync}
              className="px-4 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="px-4 h-10 rounded-xl border border-slate-200 dark:border-white/[0.1] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.05] text-sm font-medium transition-colors cursor-pointer"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Wait for user profile document creation/verification before rendering dashboard
  if (!profileReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F7F8FA] dark:bg-[#0B0D12] text-slate-600 dark:text-slate-300 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-600/25">
          <Wallet size={24} strokeWidth={2.2} />
        </div>
        <div className="flex items-center gap-2 text-sm font-medium">
          <Loader2 size={16} className="animate-spin text-indigo-600 dark:text-indigo-400" />
          <span>Syncing your private workspace...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F7F8FA] dark:bg-[#0B0D12] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white dark:bg-[#10131C] border-r border-slate-200/80 dark:border-white/[0.07] z-30">
        <div className="p-6 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-sm shadow-indigo-600/25 shrink-0">
            <Wallet size={18} strokeWidth={2.2} />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            BudgetFlow
          </span>
        </div>

        <div className="px-4 mb-4">
          <button
            type="button"
            onClick={handleAddNewClick}
            className="w-full h-11 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white text-sm font-semibold shadow-sm shadow-indigo-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Plus size={17} strokeWidth={2.5} />
            Add Expense
          </button>
        </div>

        <nav className="flex-1 px-3 space-y-1" aria-label="Primary navigation">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={cn(
                  'w-full flex items-center gap-3 px-3.5 h-11 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap',
                  active
                    ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-white/[0.04] hover:text-slate-900 dark:hover:text-white'
                )}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Budget Meter & Theme Toggle */}
        <div className="p-4 m-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/[0.06] space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-500 dark:text-slate-400">Monthly usage</span>
            <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
              {Math.round(rawSpentPercentage)}%
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-white/[0.08] overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-500',
                rawSpentPercentage > 100
                  ? 'bg-rose-500'
                  : rawSpentPercentage >= 85
                    ? 'bg-amber-500'
                    : 'bg-indigo-600 dark:bg-indigo-500'
              )}
              style={{ width: `${Math.min(rawSpentPercentage, 100)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            <span>{formatCurrency(totalSpent, budget.currency)}</span>
            <span>{formatCurrency(budget.monthlyLimit, budget.currency)}</span>
          </div>
        </div>

        <div className="px-4 pb-5 pt-2 border-t border-slate-200/70 dark:border-white/[0.06] space-y-2">
          <PWAInstallButton variant="sidebar" />
          <button
            type="button"
            onClick={handleToggleDarkMode}
            className="w-full flex items-center justify-between px-3.5 h-10 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              {isDarkMode ? <Sun size={15} /> : <Moon size={15} />}
              {isDarkMode ? 'Light mode' : 'Dark mode'}
            </span>
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              {isDarkMode ? 'On' : 'Off'}
            </span>
          </button>

          {/* Authenticated User Profile & Logout in Sidebar */}
          <div className="pt-2 mt-2 border-t border-slate-200/70 dark:border-white/[0.06] space-y-2">
            <div className="flex items-center gap-2.5 px-1">
              <UserAvatar
                name={user.displayName}
                email={user.email}
                photoURL={user.photoURL}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                  {userInfo.primary}
                </p>
                {userInfo.secondary && (
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                    {userInfo.secondary}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              disabled={isLoggingOut}
              onClick={() => void handleLogout()}
              className="w-full flex items-center justify-center gap-2 h-9 px-3 rounded-xl border border-slate-200 dark:border-white/[0.09] text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 dark:hover:border-rose-500/20 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isLoggingOut ? <Loader2 size={14} className="animate-spin" /> : <LogOut size={14} />}
              <span>{isLoggingOut ? 'Logging out...' : 'Logout'}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Top Header (56px height) */}
      <header className="lg:hidden sticky top-0 z-30 h-14 px-3.5 flex items-center justify-between gap-2 bg-white/90 dark:bg-[#10131C]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-white/[0.07]">
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-2 cursor-pointer shrink-0"
        >
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
            <Wallet size={16} strokeWidth={2.2} />
          </div>
          <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap hidden sm:inline">
            BudgetFlow
          </span>
        </button>

        <div className="flex items-center gap-1.5 min-w-0">
          <PWAInstallButton variant="header" />
          <div className="flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full bg-slate-100/90 dark:bg-white/[0.06] border border-slate-200/70 dark:border-white/[0.08] min-w-0 max-w-[180px] sm:max-w-[260px]">
            <UserAvatar
              name={user.displayName}
              email={user.email}
              photoURL={user.photoURL}
              size="sm"
              className="w-6 h-6 text-[10px]"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-slate-800 dark:text-slate-100 truncate leading-tight">
                {userInfo.primary}
              </p>
              {userInfo.secondary && (
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate leading-tight">
                  {userInfo.secondary}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={handleToggleDarkMode}
            aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
          >
            {isDarkMode ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button
            type="button"
            disabled={isLoggingOut}
            onClick={() => void handleLogout()}
            aria-label="Logout"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 disabled:opacity-60 transition-colors cursor-pointer shrink-0"
          >
            {isLoggingOut ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 lg:py-8 flex-1">
          {/* Page Header */}
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {pageMeta[activeTab].title}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                {pageMeta[activeTab].subtitle}
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {/* Desktop Top Bar User Profile & Logout */}
              <div className="hidden lg:flex items-center gap-2.5 px-3 py-1.5 rounded-2xl bg-white dark:bg-[#12151E] border border-slate-200/80 dark:border-white/[0.07]">
                <UserAvatar
                  name={user.displayName}
                  email={user.email}
                  photoURL={user.photoURL}
                  size="sm"
                />
                <div className="min-w-0 max-w-[180px] pr-1">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white truncate leading-tight">
                    {userInfo.primary}
                  </p>
                  {userInfo.secondary && (
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate leading-tight">
                      {userInfo.secondary}
                    </p>
                  )}
                </div>
                <div className="w-px h-6 bg-slate-200 dark:bg-white/[0.08]" />
                <button
                  type="button"
                  disabled={isLoggingOut}
                  onClick={() => void handleLogout()}
                  className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {isLoggingOut ? <Loader2 size={14} className="animate-spin" /> : <LogOut size={14} />}
                  <span>Logout</span>
                </button>
              </div>

              {activeTab !== 'settings' && (
                <button
                  type="button"
                  onClick={handleAddNewClick}
                  className="hidden sm:inline-flex lg:hidden items-center gap-2 px-4 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus size={16} strokeWidth={2.5} />
                  Add Expense
                </button>
              )}
            </div>
          </div>

          {dataLoading ? (
            <div className="py-24 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
              <Loader2 size={24} className="animate-spin text-indigo-600 dark:text-indigo-400" />
              <p className="text-sm font-medium">Loading your private expenses...</p>
            </div>
          ) : (

          <AnimatePresence mode="wait">
            {/* OVERVIEW TAB */}
            {activeTab === 'home' && (
              <motion.div
                key="home"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                className="space-y-6"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                  {/* Left Column: Focal Virtual Budget Card + Compact KPI Row */}
                  <div className="lg:col-span-7 flex flex-col gap-5">
                    {/* Primary Balance Card */}
                    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-[#171B30] to-slate-950 p-6 sm:p-7 text-white border border-white/[0.08] shadow-lg">
                      <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />
                      <div className="absolute -left-10 -bottom-14 w-44 h-44 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

                      <div className="relative z-10 flex flex-col justify-between h-full gap-7">
                        {/* Top Row */}
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 text-xs text-slate-300/90">
                              <span>{remaining >= 0 ? 'Available Balance' : 'Over Monthly Budget'}</span>
                              <span aria-hidden="true" className="text-white/25">·</span>
                              <span className={cn('font-medium', spendHealth.textClass)}>
                                {spendHealth.label}
                              </span>
                            </div>
                            <p className="font-mono text-3xl sm:text-4xl font-bold tabular-nums tracking-tight text-white">
                              {formatCurrency(remaining, budget.currency)}
                            </p>
                          </div>

                          {/* Minimal Metallic Chip */}
                          <div
                            aria-hidden="true"
                            className="w-10 h-7 rounded-md bg-gradient-to-tr from-amber-300/80 to-amber-100/90 border border-amber-200/40 shrink-0 opacity-90 flex flex-col justify-between p-1"
                          >
                            <div className="w-full h-px bg-amber-900/20" />
                            <div className="w-full h-px bg-amber-900/20" />
                            <div className="w-full h-px bg-amber-900/20" />
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="space-y-2">
                          <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${Math.min(rawSpentPercentage, 100)}%` }}
                              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                              className={cn(
                                'h-full rounded-full',
                                rawSpentPercentage > 100
                                  ? 'bg-rose-500'
                                  : rawSpentPercentage >= 85
                                    ? 'bg-amber-400'
                                    : 'bg-indigo-400'
                              )}
                            />
                          </div>
                          <div className="flex items-center justify-between text-xs text-slate-300/80 font-mono tabular-nums">
                            <span>{Math.round(rawSpentPercentage)}% of budget used</span>
                            <span>{daysLeft} {daysLeft === 1 ? 'day' : 'days'} left</span>
                          </div>
                        </div>

                        {/* Bottom Metadata Row */}
                        <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/10">
                          <div className="min-w-0">
                            <span className="text-[11px] text-slate-400 block">Account</span>
                            <span className="text-xs sm:text-sm font-semibold text-white truncate block mt-0.5">
                              {budget.holderName || 'Personal Account'}
                            </span>
                          </div>
                          <div>
                            <span className="text-[11px] text-slate-400 block">Monthly Limit</span>
                            <span className="font-mono text-xs sm:text-sm font-semibold tabular-nums text-white block mt-0.5">
                              {formatCurrency(budget.monthlyLimit, budget.currency)}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-[11px] text-slate-400 block">Total Spent</span>
                            <span className="font-mono text-xs sm:text-sm font-semibold tabular-nums text-white block mt-0.5">
                              {formatCurrency(totalSpent, budget.currency)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 2-Card Pace Strip */}
                    <div className="grid grid-cols-2 gap-4 flex-1">
                      <div className="rounded-2xl bg-white dark:bg-[#12151E] border border-slate-200/80 dark:border-white/[0.07] p-5 flex flex-col justify-between">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            Daily Pace
                          </span>
                          <span
                            className={cn(
                              'text-xs font-medium',
                              isPaceHealthy
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-amber-600 dark:text-amber-400'
                            )}
                          >
                            {isPaceHealthy ? 'Within pace' : 'Above pace'}
                          </span>
                        </div>
                        <div className="mt-3">
                          <p className="font-mono text-xl sm:text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                            {formatCurrency(dailyAverage, budget.currency)}
                          </p>
                          <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                            Avg over {elapsedDays} {elapsedDays === 1 ? 'day' : 'days'}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-2xl bg-white dark:bg-[#12151E] border border-slate-200/80 dark:border-white/[0.07] p-5 flex flex-col justify-between">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            Safe to Spend
                          </span>
                          <span className="text-xs text-slate-400 dark:text-slate-500">
                            per day
                          </span>
                        </div>
                        <div className="mt-3">
                          <p className="font-mono text-xl sm:text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                            {formatCurrency(dailyAllowance, budget.currency)}
                          </p>
                          <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                            For remaining {daysLeft} {daysLeft === 1 ? 'day' : 'days'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Circular Budget Gauge & Top Categories */}
                  <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#12151E] border border-slate-200/80 dark:border-white/[0.07] p-6 flex flex-col justify-between gap-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                          Budget Health
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Monthly utilization snapshot
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('reports')}
                        className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
                      >
                        Full analytics <ChevronRight size={14} />
                      </button>
                    </div>

                    <div className="flex justify-center py-1">
                      <CircularProgress percentage={rawSpentPercentage} size={156} strokeWidth={11} />
                    </div>

                    {/* Top Categories Compact Breakdown */}
                    <div className="space-y-2.5 pt-4 border-t border-slate-100 dark:border-white/[0.06]">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-500 dark:text-slate-400">
                          Top spending categories
                        </span>
                        <span className="text-slate-400 dark:text-slate-500 font-mono tabular-nums">
                          {topCategories.length} active
                        </span>
                      </div>

                      {topCategories.length > 0 ? (
                        <div className="space-y-2">
                          {topCategories.map((cat) => {
                            const pct = Math.round((cat.value / totalSpent) * 100);
                            return (
                              <div key={cat.name} className="flex items-center justify-between text-xs gap-3">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className="w-2 h-2 rounded-full shrink-0"
                                    style={{ backgroundColor: cat.color }}
                                  />
                                  <span className="text-slate-700 dark:text-slate-300 font-medium truncate">
                                    {cat.name}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2.5 font-mono tabular-nums shrink-0">
                                  <span className="text-slate-900 dark:text-white font-semibold">
                                    {formatCurrency(cat.value, budget.currency)}
                                  </span>
                                  <span className="text-slate-400 dark:text-slate-500 w-8 text-right">
                                    {pct}%
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                          No category activity recorded yet.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Recent Transactions Section */}
                <section className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                      Recent Transactions
                    </h2>
                    {expenses.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('expenses')}
                        className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
                      >
                        View all ({expenses.length}) <ChevronRight size={14} />
                      </button>
                    )}
                  </div>

                  {recentTransactions.length > 0 ? (
                    <div className="space-y-2.5">
                      <AnimatePresence initial={false}>
                        {recentTransactions.map((expense, idx) => (
                          <TransactionItem
                            key={expense.id}
                            expense={expense}
                            onDelete={handleDeleteExpense}
                            onEdit={handleEditClick}
                            index={idx}
                            currencySymbol={budget.currency}
                          />
                        ))}
                      </AnimatePresence>
                    </div>
                  ) : (
                    <div className="rounded-3xl bg-white dark:bg-[#12151E] border border-dashed border-slate-300 dark:border-white/[0.12] py-12 px-6 text-center space-y-3">
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        Your ledger is empty
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                        Start tracking your daily spending or load sample transactions to explore the dashboard.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={handleAddNewClick}
                          className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Plus size={15} />
                          Add Expense
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await restoreSampleData();
                              showToast('Loaded sample expenses', 'success');
                            } catch {
                              showToast('Could not load sample expenses.', 'error');
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl border border-slate-200 dark:border-white/[0.1] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.05] text-xs font-medium transition-colors cursor-pointer"
                        >
                          <RotateCcw size={14} />
                          Load Sample Data
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              </motion.div>
            )}

            {/* TRANSACTIONS TAB */}
            {activeTab === 'expenses' && (
              <motion.div
                key="expenses"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                className="space-y-5"
              >
                {/* Search + Sort Toolbar */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none"
                      size={17}
                    />
                    <input
                      type="text"
                      placeholder="Search by title, category, method, or note..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full h-11 pl-10 pr-9 rounded-xl bg-white dark:bg-[#12151E] border border-slate-200/90 dark:border-white/[0.08] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>

                  <div className="relative sm:w-52 shrink-0">
                    <ArrowUpDown
                      size={15}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                    <select
                      aria-label="Sort transactions"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      className="w-full h-11 pl-9 pr-4 rounded-xl bg-white dark:bg-[#12151E] border border-slate-200/90 dark:border-white/[0.08] text-sm font-medium text-slate-700 dark:text-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none cursor-pointer"
                    >
                      <option value="date-desc" className="bg-white dark:bg-slate-900">
                        Newest first
                      </option>
                      <option value="date-asc" className="bg-white dark:bg-slate-900">
                        Oldest first
                      </option>
                      <option value="amount-desc" className="bg-white dark:bg-slate-900">
                        Highest amount
                      </option>
                      <option value="amount-asc" className="bg-white dark:bg-slate-900">
                        Lowest amount
                      </option>
                    </select>
                  </div>
                </div>

                {/* Interactive Category Filter Bar */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('All')}
                    className={cn(
                      'px-3.5 h-9 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border',
                      selectedCategory === 'All'
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                        : 'bg-white dark:bg-[#12151E] text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/20'
                    )}
                  >
                    All
                  </button>
                  {(Object.keys(CATEGORIES) as CategoryType[]).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={cn(
                        'px-3.5 h-9 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border',
                        selectedCategory === cat
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                          : 'bg-white dark:bg-[#12151E] text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/20'
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Filtered Summary Line */}
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-0.5">
                  <div className="flex items-center gap-2">
                    <span>
                      Showing <strong className="text-slate-800 dark:text-slate-200 font-semibold">{filteredExpenses.length}</strong>{' '}
                      {filteredExpenses.length === 1 ? 'transaction' : 'transactions'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                      {formatCurrency(filteredTotal, budget.currency)}
                    </span>
                  </div>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedCategory('All');
                      }}
                      className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium cursor-pointer"
                    >
                      Clear filters
                    </button>
                  )}
                </div>

                {/* Expense List */}
                {filteredExpenses.length > 0 ? (
                  groupedExpenses ? (
                    <div className="space-y-6">
                      {groupedExpenses.map(([dateKey, items]) => {
                        const dayTotal = items.reduce((s, e) => s + e.amount, 0);
                        return (
                          <div key={dateKey} className="space-y-2.5">
                            <div className="flex items-center justify-between gap-3 px-1">
                              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                {formatRelativeDate(dateKey, true)}
                              </span>
                              <div className="flex-1 h-px bg-slate-200/80 dark:bg-white/[0.06]" />
                              <span className="text-xs font-mono font-medium tabular-nums text-slate-500 dark:text-slate-400">
                                {formatCurrency(dayTotal, budget.currency)}
                              </span>
                            </div>
                            <div className="space-y-2.5">
                              {items.map((expense, idx) => (
                                <TransactionItem
                                  key={expense.id}
                                  expense={expense}
                                  onDelete={handleDeleteExpense}
                                  onEdit={handleEditClick}
                                  index={idx}
                                  currencySymbol={budget.currency}
                                  hideDate
                                />
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {filteredExpenses.map((expense, idx) => (
                        <TransactionItem
                          key={expense.id}
                          expense={expense}
                          onDelete={handleDeleteExpense}
                          onEdit={handleEditClick}
                          index={idx}
                          currencySymbol={budget.currency}
                        />
                      ))}
                    </div>
                  )
                ) : (
                  <div className="rounded-3xl bg-white dark:bg-[#12151E] border border-dashed border-slate-300 dark:border-white/[0.12] py-14 px-6 text-center space-y-3">
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      {hasActiveFilters ? 'No matching transactions' : 'No transactions recorded yet'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {hasActiveFilters
                        ? 'Try adjusting your search keywords or selecting a different category.'
                        : 'Add your first expense to begin building your spending history.'}
                    </p>
                    <div className="pt-1">
                      {hasActiveFilters ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            setSelectedCategory('All');
                          }}
                          className="px-4 h-10 rounded-xl border border-slate-200 dark:border-white/[0.1] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/[0.05] transition-colors cursor-pointer"
                        >
                          Reset Filters
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleAddNewClick}
                          className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Plus size={15} />
                          Add Expense
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* ANALYTICS TAB */}
            {activeTab === 'reports' && (
              <motion.div
                key="reports"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
              >
                <ReportsView
                  expenses={expenses}
                  currencySymbol={budget.currency}
                  monthlyLimit={budget.monthlyLimit}
                  onAddExpense={handleAddNewClick}
                />
              </motion.div>
            )}

            {/* SETTINGS TAB */}
            {activeTab === 'settings' && (
              <motion.div
                key="settings"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
              >
                {/* Left Column: Budget & Account Preferences */}
                <div className="lg:col-span-7 space-y-6">
                  {/* Monthly Budget Limit Card */}
                  <section className="rounded-3xl bg-white dark:bg-[#12151E] border border-slate-200/80 dark:border-white/[0.07] p-6 space-y-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                          Monthly Budget Target
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Used to calculate remaining balance, health gauge, and daily pace.
                        </p>
                      </div>
                      <span className="font-mono text-lg font-bold tabular-nums text-indigo-600 dark:text-indigo-400 shrink-0">
                        {formatCurrency(budget.monthlyLimit, budget.currency)}
                      </span>
                    </div>

                    <div className="space-y-4">
                      <input
                        type="range"
                        aria-label="Monthly budget slider"
                        min="1000"
                        max="100000"
                        step="500"
                        value={Math.min(budget.monthlyLimit, 100000)}
                        onChange={(e) =>
                          setBudget({ ...budget, monthlyLimit: parseInt(e.target.value, 10) })
                        }
                        className="w-full h-1.5 bg-slate-200 dark:bg-white/10 rounded-full appearance-none cursor-pointer accent-indigo-600"
                      />

                      <div className="flex flex-wrap gap-2">
                        {BUDGET_PRESETS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setBudget({ ...budget, monthlyLimit: preset })}
                            className={cn(
                              'px-3 h-9 rounded-lg text-xs font-mono font-medium tabular-nums border transition-colors cursor-pointer',
                              budget.monthlyLimit === preset
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-slate-50 dark:bg-white/[0.04] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/20'
                            )}
                          >
                            {formatCurrency(preset, budget.currency)}
                          </button>
                        ))}
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="custom-budget-input"
                          className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                        >
                          Exact Monthly Limit ({budget.currency})
                        </label>
                        <input
                          id="custom-budget-input"
                          type="number"
                          min="0"
                          value={budget.monthlyLimit}
                          onChange={(e) =>
                            setBudget({
                              ...budget,
                              monthlyLimit: Math.max(0, parseInt(e.target.value, 10) || 0),
                            })
                          }
                          className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.08] font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                        />
                      </div>
                    </div>
                  </section>

                  {/* Account Name & Currency */}
                  <section className="rounded-3xl bg-white dark:bg-[#12151E] border border-slate-200/80 dark:border-white/[0.07] p-6 space-y-5">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                        Account & Currency
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Personalize your card label and display currency across all reports.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="holder-name"
                        className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                      >
                        Account Label
                      </label>
                      <input
                        id="holder-name"
                        type="text"
                        maxLength={32}
                        value={budget.holderName || ''}
                        onChange={(e) => setBudget({ ...budget, holderName: e.target.value })}
                        placeholder="Personal Account"
                        className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.08] text-sm font-medium text-slate-900 dark:text-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                      />
                    </div>

                    <div className="space-y-2">
                      <span className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                        Preferred Currency
                      </span>
                      <div className="grid grid-cols-5 gap-2">
                        {CURRENCIES.map((c) => {
                          const active = budget.currency === c.symbol;
                          return (
                            <button
                              key={c.code}
                              type="button"
                              onClick={() => setBudget({ ...budget, currency: c.symbol })}
                              className={cn(
                                'py-2.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer',
                                active
                                  ? 'bg-indigo-600 text-white border-indigo-600'
                                  : 'bg-slate-50 dark:bg-white/[0.04] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/20'
                              )}
                            >
                              <span className="text-base font-bold leading-none">{c.symbol}</span>
                              <span
                                className={cn(
                                  'text-[10px] font-medium',
                                  active ? 'text-indigo-100' : 'text-slate-400 dark:text-slate-500'
                                )}
                              >
                                {c.code}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </section>
                </div>

                {/* Right Column: Appearance & Data Portability */}
                <div className="lg:col-span-5 space-y-6">
                  {/* Appearance Card */}
                  <section className="rounded-3xl bg-white dark:bg-[#12151E] border border-slate-200/80 dark:border-white/[0.07] p-6 space-y-4">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                        Appearance
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Switch between crisp light and obsidian dark themes.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.04]">
                      <button
                        type="button"
                        onClick={() => handleSetDarkMode(false)}
                        className={cn(
                          'h-10 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer',
                          !isDarkMode
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        )}
                      >
                        <Sun size={15} />
                        Light
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetDarkMode(true)}
                        className={cn(
                          'h-10 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer',
                          isDarkMode
                            ? 'bg-slate-800 text-white shadow-sm'
                            : 'text-slate-500 hover:text-slate-900'
                        )}
                      >
                        <Moon size={15} />
                        Dark
                      </button>
                    </div>
                  </section>

                  {/* Data Backup & Portability */}
                  <section className="rounded-3xl bg-white dark:bg-[#12151E] border border-slate-200/80 dark:border-white/[0.07] p-6 space-y-4">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                        Data & Backups
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Export spreadsheets or back up and restore your cloud ledger.
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={exportToCSV}
                          className="h-11 px-4 rounded-xl bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] border border-slate-200 dark:border-white/[0.08] text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <Download size={15} />
                          Export CSV
                        </button>
                        <button
                          type="button"
                          onClick={exportToJSON}
                          className="h-11 px-4 rounded-xl bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] border border-slate-200 dark:border-white/[0.08] text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <Download size={15} />
                          Backup JSON
                        </button>
                      </div>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="application/json,.json"
                        onChange={handleImportFile}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full h-11 px-4 rounded-xl bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] border border-slate-200 dark:border-white/[0.08] text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Upload size={15} />
                        Import JSON Backup
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await restoreSampleData();
                            showToast('Restored sample transactions', 'success');
                          } catch {
                            showToast('Could not load sample transactions.', 'error');
                          }
                        }}
                        className="w-full h-11 px-4 rounded-xl border border-slate-200 dark:border-white/[0.08] hover:bg-slate-50 dark:hover:bg-white/[0.04] text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <RotateCcw size={14} />
                        Load Sample Transactions
                      </button>
                    </div>
                  </section>

                  {/* Danger Zone */}
                  <section className="rounded-3xl bg-rose-50/60 dark:bg-rose-500/[0.05] border border-rose-200/80 dark:border-rose-500/20 p-5 flex items-center justify-between gap-4">
                    <div>
                      <h3 className="text-sm font-semibold text-rose-700 dark:text-rose-400">
                        Clear All Transactions
                      </h3>
                      <p className="text-xs text-rose-600/80 dark:text-rose-400/70 mt-0.5">
                        Permanently removes all {expenses.length} saved entries from your cloud account.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={expenses.length === 0}
                      onClick={() => setIsClearDialogOpen(true)}
                      className="px-4 h-10 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Trash2 size={14} />
                      Clear All
                    </button>
                  </section>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (compact 64px height) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#10131C]/95 backdrop-blur-md border-t border-slate-200/80 dark:border-white/[0.08] pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-16 max-w-lg mx-auto px-2">
          <MobileNavButton
            active={activeTab === 'home'}
            icon={<LayoutDashboard size={20} />}
            label="Overview"
            onClick={() => setActiveTab('home')}
          />
          <MobileNavButton
            active={activeTab === 'expenses'}
            icon={<ReceiptText size={20} />}
            label="Ledger"
            onClick={() => setActiveTab('expenses')}
          />

          {/* Centered Thumb-Zone Add Trigger */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={handleAddNewClick}
              aria-label="Add Expense"
              className="w-12 h-12 -mt-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white shadow-lg shadow-indigo-600/30 flex items-center justify-center transition-transform cursor-pointer"
            >
              <Plus size={22} strokeWidth={2.5} />
            </button>
          </div>

          <MobileNavButton
            active={activeTab === 'reports'}
            icon={<BarChart3 size={20} />}
            label="Analytics"
            onClick={() => setActiveTab('reports')}
          />
          <MobileNavButton
            active={activeTab === 'settings'}
            icon={<Settings size={20} />}
            label="Settings"
            onClick={() => setActiveTab('settings')}
          />
        </div>
      </nav>

      {/* Add / Edit Expense Modal */}
      <AddExpenseSheet
        isOpen={isSheetOpen}
        onClose={() => {
          setIsSheetOpen(false);
          setExpenseToEdit(null);
        }}
        onAdd={handleAddExpense}
        expenseToEdit={expenseToEdit}
        onUpdate={handleUpdateExpense}
        currencySymbol={budget.currency}
      />

      {/* In-App Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isClearDialogOpen}
        title="Clear all transactions?"
        description="This will permanently delete every recorded expense from your private cloud ledger. You can export a JSON backup first if you want to keep a copy."
        confirmLabel="Clear All"
        cancelLabel="Keep Data"
        destructive
        onCancel={() => setIsClearDialogOpen(false)}
        onConfirm={async () => {
          setIsClearDialogOpen(false);
          try {
            await clearAllExpenses();
            showToast('All transactions cleared', 'info');
          } catch {
            showToast('Could not clear transactions. Please try again.', 'error');
          }
        }}
      />

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator />

      {/* Non-Blocking Toast Feedback Bar */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            role="status"
            aria-live="polite"
            className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto sm:right-6 z-50 flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-900 dark:bg-slate-800 text-white shadow-2xl border border-white/10 sm:min-w-[280px] max-w-md"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {toast.tone === 'error' ? (
                <AlertCircle size={17} className="text-rose-400 shrink-0" />
              ) : (
                <CheckCircle2 size={17} className="text-emerald-400 shrink-0" />
              )}
              <span className="text-xs sm:text-sm font-medium truncate">{toast.message}</span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {toast.undoExpense && (
                <button
                  type="button"
                  onClick={handleUndoDelete}
                  className="px-2.5 py-1 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Undo
                </button>
              )}
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Dismiss notification"
                className="p-1 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MobileNavButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors cursor-pointer',
        active
          ? 'text-indigo-600 dark:text-indigo-400'
          : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
      )}
    >
      {icon}
      <span className="text-[11px] font-medium leading-none">{label}</span>
    </button>
  );
}
