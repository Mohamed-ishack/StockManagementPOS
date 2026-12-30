import React from 'react';
import {
  TrendingUp,
  TrendingDown,
  ShoppingCart,
  Receipt,
  Boxes,
  CreditCard,
  AlertTriangle,
  ArrowUpRight,
  Wallet,
  Smartphone,
} from 'lucide-react';
import type { ReportSummaryMetrics } from '../../types';

interface ReportSummaryCardsProps {
  metrics: ReportSummaryMetrics | null;
  isLoading?: boolean;
}

export const ReportSummaryCards: React.FC<ReportSummaryCardsProps> = ({
  metrics,
  isLoading = false,
}) => {
  const formatCurrency = (val: number | undefined | null) => {
    const num = val ?? 0;
    return `₹${Number(num).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 animate-pulse">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-28 bg-white/70 rounded-2xl border border-slate-200/80 p-4" />
        ))}
      </div>
    );
  }

  if (!metrics) return null;

  const profitMargin =
    metrics.totalSales > 0
      ? ((metrics.netProfit / metrics.totalSales) * 100).toFixed(1)
      : '0.0';

  return (
    <div className="space-y-3">
      {/* Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* 1. Total Sales */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs relative overflow-hidden group hover:border-indigo-300 transition">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Sales</span>
            <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <Receipt className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-black text-slate-900 tracking-tight">
            {formatCurrency(metrics.totalSales)}
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
            <span>{metrics.totalInvoices} Invoices</span>
            <span className="text-emerald-600 font-semibold flex items-center gap-0.5">
              <ArrowUpRight className="w-3 h-3" /> Realized
            </span>
          </div>
        </div>

        {/* 2. Total Purchases */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs relative overflow-hidden group hover:border-sky-300 transition">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Purchases</span>
            <span className="p-2 rounded-xl bg-sky-50 text-sky-600">
              <ShoppingCart className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-black text-slate-900 tracking-tight">
            {formatCurrency(metrics.totalPurchases)}
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
            <span>Procurement cost</span>
            <span className="text-slate-600 font-medium">Inward stock</span>
          </div>
        </div>

        {/* 3. Stock Value */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs relative overflow-hidden group hover:border-amber-300 transition">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Stock Valuation</span>
            <span className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Boxes className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-black text-slate-900 tracking-tight">
            {formatCurrency(metrics.currentStockValue)}
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] pt-2 border-t border-slate-100">
            <span className="text-slate-500">At cost price</span>
            {metrics.lowStockCount > 0 ? (
              <span className="text-amber-700 font-bold flex items-center gap-1 bg-amber-50 px-1.5 py-0.5 rounded">
                <AlertTriangle className="w-3 h-3" /> {metrics.lowStockCount} Low
              </span>
            ) : (
              <span className="text-emerald-600 font-semibold">Healthy</span>
            )}
          </div>
        </div>

        {/* 4. Operating Expenses */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs relative overflow-hidden group hover:border-rose-300 transition">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Expenses</span>
            <span className="p-2 rounded-xl bg-rose-50 text-rose-600">
              <CreditCard className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-black text-rose-600 tracking-tight">
            {formatCurrency(metrics.totalExpenses)}
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
            <span>Operating overheads</span>
            <span className="text-rose-600 font-semibold flex items-center gap-0.5">
              <TrendingDown className="w-3 h-3" /> Outflow
            </span>
          </div>
        </div>

        {/* 5. Estimated Net Profit */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs relative overflow-hidden group hover:border-emerald-300 transition">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Estimated Profit</span>
            <span
              className={`p-2 rounded-xl ${
                metrics.netProfit >= 0
                  ? 'bg-emerald-50 text-emerald-600'
                  : 'bg-rose-50 text-rose-600'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div
            className={`text-xl font-black tracking-tight ${
              metrics.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'
            }`}
          >
            {formatCurrency(metrics.netProfit)}
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
            <span>Sales - COGS - Exp</span>
            <span className="font-bold text-indigo-600">{profitMargin}% Margin</span>
          </div>
        </div>
      </div>

      {/* Payment Mode Strip */}
      <div className="bg-slate-50/80 rounded-xl p-3 border border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
        <span className="text-slate-500 font-medium">Payment Mode Summary:</span>
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5 font-semibold text-slate-700">
            <Wallet className="w-3.5 h-3.5 text-emerald-600" />
            Cash: <strong className="text-slate-900">{formatCurrency(metrics.cashSales)}</strong>
          </span>
          <span className="flex items-center gap-1.5 font-semibold text-slate-700">
            <Smartphone className="w-3.5 h-3.5 text-indigo-600" />
            UPI / GPay: <strong className="text-slate-900">{formatCurrency(metrics.upiSales)}</strong>
          </span>
          <span className="flex items-center gap-1.5 font-semibold text-slate-700">
            <CreditCard className="w-3.5 h-3.5 text-sky-600" />
            Card: <strong className="text-slate-900">{formatCurrency(metrics.cardSales)}</strong>
          </span>
          {metrics.otherSales > 0 && (
            <span className="flex items-center gap-1.5 font-semibold text-slate-700">
              Other / Bank: <strong className="text-slate-900">{formatCurrency(metrics.otherSales)}</strong>
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReportSummaryCards;
