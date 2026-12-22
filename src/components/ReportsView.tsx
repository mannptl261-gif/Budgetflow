/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { Plus, BarChart3 } from 'lucide-react';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import { Expense, CATEGORIES, PAYMENT_METHODS, CategoryType, PaymentMethod } from '../types';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
} from 'date-fns';
import { motion } from 'motion/react';
import { formatCurrency, parseLocalDate, cn } from '../lib/utils';

interface ReportsViewProps {
  expenses: Expense[];
  currencySymbol?: string;
  monthlyLimit: number;
  onAddExpense: () => void;
}

export function ReportsView({
  expenses,
  currencySymbol = '₹',
  monthlyLimit,
  onAddExpense,
}: ReportsViewProps) {
  const totalSpent = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount, 0),
    [expenses]
  );

  const categoryData = useMemo(() => {
    return (Object.keys(CATEGORIES) as CategoryType[])
      .map((cat) => {
        const items = expenses.filter((e) => e.category === cat);
        const total = items.reduce((sum, e) => sum + e.amount, 0);
        return {
          name: cat,
          value: total,
          count: items.length,
          color: CATEGORIES[cat].color,
          icon: CATEGORIES[cat].icon,
        };
      })
      .filter((d) => d.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [expenses]);

  const paymentMethodData = useMemo(() => {
    return (Object.keys(PAYMENT_METHODS) as PaymentMethod[])
      .map((method) => {
        const items = expenses.filter((e) => e.paymentMethod === method);
        const total = items.reduce((sum, e) => sum + e.amount, 0);
        return {
          name: method,
          value: total,
          count: items.length,
          icon: PAYMENT_METHODS[method].icon,
        };
      })
      .filter((d) => d.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [expenses]);

  const { dailyData, elapsedDays, currentMonthLabel } = useMemo(() => {
    const now = new Date();
    const days = eachDayOfInterval({
      start: startOfMonth(now),
      end: endOfMonth(now),
    });

    const spendByDate = new Map<string, number>();
    expenses.forEach((e) => {
      spendByDate.set(e.date, (spendByDate.get(e.date) || 0) + e.amount);
    });

    const data = days.map((day) => {
      const dateStr = format(day, 'yyyy-MM-dd');
      return {
        day: format(day, 'd'),
        fullDate: format(day, 'MMM d'),
        amount: spendByDate.get(dateStr) || 0,
      };
    });

    return {
      dailyData: data,
      elapsedDays: Math.max(now.getDate(), 1),
      currentMonthLabel: format(now, 'MMMM yyyy'),
    };
  }, [expenses]);

  const weeklyData = useMemo(() => {
    const buckets = [
      { name: 'Mon', amount: 0 },
      { name: 'Tue', amount: 0 },
      { name: 'Wed', amount: 0 },
      { name: 'Thu', amount: 0 },
      { name: 'Fri', amount: 0 },
      { name: 'Sat', amount: 0 },
      { name: 'Sun', amount: 0 },
    ];

    expenses.forEach((e) => {
      const parsed = parseLocalDate(e.date);
      if (!parsed) return;
      const dayName = format(parsed, 'EEE');
      const match = buckets.find((b) => b.name === dayName);
      if (match) match.amount += e.amount;
    });

    return buckets;
  }, [expenses]);

  const topCategory = categoryData[0];
  const dailyAverage = Math.round(totalSpent / elapsedDays);
  const largestExpense = useMemo(
    () =>
      expenses.reduce<Expense | null>(
        (max, curr) => (!max || curr.amount > max.amount ? curr : max),
        null
      ),
    [expenses]
  );

  if (expenses.length === 0) {
    return (
      <div className="rounded-3xl bg-white dark:bg-[#12151E] border border-slate-200/80 dark:border-white/[0.07] py-16 px-6 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
          <BarChart3 size={26} />
        </div>
        <div className="space-y-1 max-w-xs mx-auto">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            No spending insights yet
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Log your first expense to unlock daily trends, category breakdowns, and weekly spending patterns.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddExpense}
          className="inline-flex items-center gap-2 px-5 h-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          <Plus size={16} />
          Add First Expense
        </button>
      </div>
    );
  }

  const maxWeekly = Math.max(...weeklyData.map((d) => d.amount), 1);

  return (
    <div className="space-y-6">
      {/* Summary KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-[#12151E] border border-slate-200/80 dark:border-white/[0.07]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Spent</p>
          <p className="text-xl sm:text-2xl font-mono font-bold tabular-nums text-slate-900 dark:text-white mt-1.5">
            {formatCurrency(totalSpent, currencySymbol)}
          </p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            of {formatCurrency(monthlyLimit, currencySymbol)} budget
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#12151E] border border-slate-200/80 dark:border-white/[0.07]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Top Category</p>
          <p className="text-xl sm:text-2xl font-display font-bold text-slate-900 dark:text-white mt-1.5 truncate">
            {topCategory?.name || 'None'}
          </p>
          {topCategory && (
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 font-mono tabular-nums">
              {Math.round((topCategory.value / totalSpent) * 100)}% · {formatCurrency(topCategory.value, currencySymbol)}
            </p>
          )}
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#12151E] border border-slate-200/80 dark:border-white/[0.07]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Daily Average</p>
          <p className="text-xl sm:text-2xl font-mono font-bold tabular-nums text-slate-900 dark:text-white mt-1.5">
            {formatCurrency(dailyAverage, currencySymbol)}
          </p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            Across {elapsedDays} {elapsedDays === 1 ? 'day' : 'days'} this month
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#12151E] border border-slate-200/80 dark:border-white/[0.07]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Largest Entry</p>
          <p className="text-xl sm:text-2xl font-mono font-bold tabular-nums text-slate-900 dark:text-white mt-1.5">
            {largestExpense ? formatCurrency(largestExpense.amount, currencySymbol) : '—'}
          </p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 truncate">
            {largestExpense?.title || 'No entries'}
          </p>
        </div>
      </div>

      {/* Main Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Monthly Daily Flow Area Chart */}
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#12151E] border border-slate-200/80 dark:border-white/[0.07] p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Monthly Spending Flow
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Daily totals across {currentMonthLabel}
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500">
              {expenses.length} {expenses.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>

          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyData} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="budgetflowAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="currentColor"
                  className="text-slate-200 dark:text-white/[0.06]"
                />
                <XAxis
                  dataKey="day"
                  fontSize={11}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                  minTickGap={16}
                  tick={{ fill: '#94a3b8' }}
                />
                <YAxis
                  fontSize={11}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94a3b8' }}
                  width={48}
                  tickFormatter={(v) => (v === 0 ? '' : `${currencySymbol}${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}`)}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const point = payload[0].payload as { fullDate: string; amount: number };
                    return (
                      <div className="rounded-xl bg-slate-900 dark:bg-slate-800 text-white px-3.5 py-2.5 shadow-xl border border-white/10">
                        <p className="text-[11px] text-slate-300">{point.fullDate}</p>
                        <p className="text-sm font-mono font-bold tabular-nums mt-0.5">
                          {formatCurrency(point.amount, currencySymbol)}
                        </p>
                      </div>
                    );
                  }}
                  cursor={{ stroke: '#6366f1', strokeWidth: 1.5, strokeDasharray: '3 3' }}
                />
                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#budgetflowAreaFill)"
                  activeDot={{ r: 5, fill: '#6366f1', stroke: '#ffffff', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Category Split Donut & Full Breakdown */}
        <section className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#12151E] border border-slate-200/80 dark:border-white/[0.07] p-6 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Category Breakdown
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Share of total spending by category
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-6">
            <div className="h-[156px] w-[156px] relative shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={72}
                    paddingAngle={4}
                    dataKey="value"
                    stroke="none"
                  >
                    {categoryData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const item = payload[0].payload as { name: string; value: number };
                      return (
                        <div className="rounded-xl bg-slate-900 text-white px-3 py-2 shadow-xl border border-white/10 text-xs">
                          <span className="font-medium">{item.name}: </span>
                          <span className="font-mono font-bold tabular-nums">
                            {formatCurrency(item.value, currencySymbol)}
                          </span>
                        </div>
                      );
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-4 text-center">
                <span className="text-[11px] text-slate-400 dark:text-slate-500">Total</span>
                <span className="font-mono font-bold text-sm tabular-nums text-slate-900 dark:text-white mt-0.5 truncate max-w-[92px]">
                  {formatCurrency(totalSpent, currencySymbol)}
                </span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-3 max-h-[200px] overflow-y-auto pr-1">
              {categoryData.map((d) => {
                const pct = Math.round((d.value / totalSpent) * 100);
                return (
                  <div key={d.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: d.color }}
                        />
                        <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
                          {d.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                        <span className="text-slate-900 dark:text-white font-semibold">
                          {formatCurrency(d.value, currencySymbol)}
                        </span>
                        <span className="text-slate-400 dark:text-slate-500 w-8 text-right">
                          {pct}%
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 dark:bg-white/[0.06] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: d.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Weekly Rhythm Column Chart */}
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#12151E] border border-slate-200/80 dark:border-white/[0.07] p-6 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Weekly Spending Rhythm
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Distribution of expenses by day of the week
            </p>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-[180px] pt-6">
            {weeklyData.map((day, idx) => {
              const heightPct = day.amount > 0 ? Math.max((day.amount / maxWeekly) * 100, 10) : 4;
              return (
                <div key={day.name} className="flex flex-col items-center gap-2.5 h-full group">
                  <div className="flex-1 w-full flex items-end justify-center relative">
                    <div className="absolute -top-6 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 dark:bg-slate-800 text-white text-[11px] font-mono font-semibold tabular-nums py-1 px-2 rounded-lg pointer-events-none shadow-lg whitespace-nowrap z-10">
                      {formatCurrency(day.amount, currencySymbol)}
                    </div>
                    <motion.div
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ duration: 0.4, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                      style={{ height: `${heightPct}%`, transformOrigin: 'bottom' }}
                      className={cn(
                        'w-7 sm:w-9 rounded-t-xl rounded-b-md transition-colors',
                        day.amount > 0
                          ? 'bg-indigo-600/85 dark:bg-indigo-500/85 group-hover:bg-indigo-600 dark:group-hover:bg-indigo-400'
                          : 'bg-slate-100 dark:bg-white/[0.06]'
                      )}
                    />
                  </div>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {day.name}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Payment Method Split */}
        <section className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#12151E] border border-slate-200/80 dark:border-white/[0.07] p-6 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Payment Methods
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              How your transactions are funded
            </p>
          </div>

          <div className="space-y-3.5 pt-1">
            {paymentMethodData.map((item) => {
              const Icon = item.icon;
              const pct = Math.round((item.value / totalSpent) * 100);
              return (
                <div key={item.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                        <Icon size={15} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-slate-800 dark:text-slate-100 text-xs sm:text-sm truncate">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-slate-400 dark:text-slate-500">
                          {item.count} {item.count === 1 ? 'transaction' : 'transactions'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(item.value, currencySymbol)}
                      </p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500">{pct}%</p>
                    </div>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 dark:bg-white/[0.06] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 dark:bg-indigo-500 rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
