import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  IndianRupee,
  TrendingUp,
  Truck,
  Receipt,
  Wallet,
  AlertTriangle,
  XCircle,
  RefreshCw,
  ArrowUpRight,
  ShoppingCart,
  PlusCircle,
  Eye,
  CheckCircle2,
  CreditCard,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import dashboardService from '../services/dashboardService';
import stockService from '../services/stockService';
import saleService from '../services/saleService';
import purchaseService from '../services/purchaseService';
import paymentService from '../services/paymentService';
import type {
  DashboardSummary,
  DashboardCharts,
  ProductStock,
  SaleResponse,
  PurchaseResponse,
  PaymentResponse,
} from '../types';
import { formatCurrency, formatDate } from '../utils';
import { Badge } from '../components/common/Badge';
import { ErrorState } from '../components/common/ErrorState';

export const DashboardPage: React.FC = () => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [charts, setCharts] = useState<DashboardCharts | null>(null);
  const [lowStockProducts, setLowStockProducts] = useState<ProductStock[]>([]);
  const [recentSales, setRecentSales] = useState<SaleResponse[]>([]);
  const [recentPurchases, setRecentPurchases] = useState<PurchaseResponse[]>([]);
  const [recentPayments, setRecentPayments] = useState<PaymentResponse[]>([]);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = useCallback(async (isRefreshAction = false) => {
    try {
      if (isRefreshAction) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      const [summaryRes, chartsRes, lowStockRes, salesRes, purchasesRes, paymentsRes] =
        await Promise.all([
          dashboardService.getSummary(),
          dashboardService.getCharts(),
          stockService.getLowStockProducts(0, 5),
          saleService.getSales({ page: 0, size: 5, sort: 'saleDate,desc' }),
          purchaseService.getPurchases({ page: 0, size: 5, sort: 'purchaseDate,desc' }),
          paymentService.getPayments({ page: 0, size: 5, sort: 'paymentDate,desc' }),
        ]);

      setSummary(summaryRes);
      setCharts(chartsRes);
      setLowStockProducts(lowStockRes.content || []);
      setRecentSales(salesRes.content || []);
      setRecentPurchases(purchasesRes.content || []);
      setRecentPayments(paymentsRes.content || []);
    } catch (err: unknown) {
      console.error('Failed to load dashboard data:', err);
      const msg =
        (err as { message?: string; response?: { data?: { message?: string } } })?.response?.data
          ?.message ||
        (err as { message?: string })?.message ||
        'Unable to retrieve live dashboard metrics.';
      setError(msg);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  if (isLoading && !summary) {
    return <DashboardSkeleton />;
  }

  if (error && !summary) {
    return (
      <ErrorState
        title="Dashboard Offline"
        message={error}
        onRetry={() => fetchDashboardData()}
      />
    );
  }

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200/80">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Executive Dashboard</h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Connected
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Real-time business performance, revenue velocity, inventory valuation, and cashflow
          </p>
        </div>

        {/* Quick Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => fetchDashboardData(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition shadow-xs disabled:opacity-50"
            title="Refresh dashboard data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-indigo-600' : ''}`} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>

          <Link
            to="/sales/create"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition shadow-sm"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>New Sale (POS)</span>
          </Link>

          <Link
            to="/purchases/create"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition shadow-xs"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>New Purchase</span>
          </Link>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 8 DASHBOARD METRIC CARDS                                */}
      {/* ======================================================== */}
      <div>
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Key Performance Indicators</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. Total Products */}
          <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs hover:border-indigo-200 transition group">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Products</span>
              <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600 group-hover:scale-105 transition-transform">
                <Package className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <span className="text-2xl font-bold text-slate-900 tracking-tight">{summary?.totalProducts || 0}</span>
            </div>
            <p className="mt-1 text-xs text-slate-500 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>{summary?.activeProducts || 0} Active in Catalog</span>
            </p>
          </div>

          {/* 2. Stock Value */}
          <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs hover:border-emerald-200 transition group">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Stock Value</span>
              <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600 group-hover:scale-105 transition-transform">
                <IndianRupee className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <span className="text-2xl font-bold text-slate-900 tracking-tight">
                {formatCurrency(summary?.currentStockValue)}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">Valuation at purchase cost</p>
          </div>

          {/* 3. Today's Sales */}
          <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs hover:border-blue-200 transition group">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Today's Sales</span>
              <div className="p-2 rounded-lg bg-blue-50 text-blue-600 group-hover:scale-105 transition-transform">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <span className="text-2xl font-bold text-blue-700 tracking-tight">
                {formatCurrency(summary?.todaySales)}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">Gross revenue for today</p>
          </div>

          {/* 4. Today's Purchases */}
          <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs hover:border-amber-200 transition group">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Today's Purchases</span>
              <div className="p-2 rounded-lg bg-amber-50 text-amber-600 group-hover:scale-105 transition-transform">
                <Truck className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <span className="text-2xl font-bold text-slate-900 tracking-tight">
                {formatCurrency(summary?.todayPurchases)}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">Procurement spend for today</p>
          </div>

          {/* 5. Today's Expenses */}
          <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs hover:border-rose-200 transition group">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Today's Expenses</span>
              <div className="p-2 rounded-lg bg-rose-50 text-rose-600 group-hover:scale-105 transition-transform">
                <Receipt className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <span className="text-2xl font-bold text-rose-600 tracking-tight">
                {formatCurrency(summary?.todayExpenses)}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">Operating overhead recorded</p>
          </div>

          {/* 6. Today's Profit */}
          <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs hover:border-indigo-200 transition group">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Today's Profit</span>
              <div
                className={`p-2 rounded-lg transition-transform group-hover:scale-105 ${
                  (summary?.todayProfit ?? 0) >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                }`}
              >
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <span
                className={`text-2xl font-bold tracking-tight ${
                  (summary?.todayProfit ?? 0) >= 0 ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {formatCurrency(summary?.todayProfit)}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">Sales - COGS - Expenses</p>
          </div>

          {/* 7. Low Stock */}
          <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs hover:border-amber-200 transition group">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Low Stock</span>
              <div className="p-2 rounded-lg bg-amber-50 text-amber-600 group-hover:scale-105 transition-transform">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <span className="text-2xl font-bold text-amber-600 tracking-tight">
                {summary?.lowStockCount || 0}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">Below minimum safety threshold</p>
          </div>

          {/* 8. Out of Stock */}
          <div className="p-4 bg-white rounded-xl border border-slate-200/80 shadow-xs hover:border-rose-200 transition group">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Out of Stock</span>
              <div className="p-2 rounded-lg bg-rose-50 text-rose-600 group-hover:scale-105 transition-transform">
                <XCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <span className="text-2xl font-bold text-rose-600 tracking-tight">
                {summary?.outOfStockCount || 0}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">Zero inventory items</p>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 6 ANALYTICAL CHARTS (RECHARTS)                          */}
      {/* ======================================================== */}
      <div className="space-y-6">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Analytical Trends & Breakdown</h2>

        {/* Primary Row: Sales vs Purchase Comparison & Category Sales */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chart 1: Sales vs Purchase Trend */}
          <div className="p-5 bg-white rounded-xl border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Sales vs. Purchase Trend</h3>
                <p className="text-xs text-slate-500">Comparative revenue vs procurement over the last 7 days</p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1.5 text-indigo-700 font-semibold">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" /> Sales
                </span>
                <span className="flex items-center gap-1.5 text-cyan-700 font-semibold">
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" /> Purchases
                </span>
              </div>
            </div>

            <div className="h-64 w-full">
              {charts?.salesVsPurchases && charts.salesVsPurchases.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={charts.salesVsPurchases}>
                    <defs>
                      <linearGradient id="chartColorSales" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="chartColorPurchases" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="date" tickFormatter={formatDate} stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={(v) => `₹${v}`} />
                    <Tooltip
                      formatter={(val: unknown) => [formatCurrency(Number(val)), '']}
                      labelFormatter={(lbl) => formatDate(String(lbl))}
                    />
                    <Legend />
                    <Area
                      type="monotone"
                      dataKey="sales"
                      name="Sales"
                      stroke="#4f46e5"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#chartColorSales)"
                    />
                    <Area
                      type="monotone"
                      dataKey="purchases"
                      name="Purchases"
                      stroke="#06b6d4"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#chartColorPurchases)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  No sales or purchase activity recorded in the last 7 days.
                </div>
              )}
            </div>
          </div>

          {/* Chart 2: Category Sales */}
          <div className="p-5 bg-white rounded-xl border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Category Sales Breakdown</h3>
                <p className="text-xs text-slate-500">Revenue contribution grouped by product category</p>
              </div>
            </div>

            <div className="h-64 w-full">
              {charts?.salesByCategory && charts.salesByCategory.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.salesByCategory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="categoryName" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={(v) => `₹${v}`} />
                    <Tooltip
                      formatter={(val: unknown) => [formatCurrency(Number(val)), 'Total Revenue']}
                    />
                    <Bar dataKey="totalSales" name="Sales" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  No category sales recorded yet.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Secondary Row: 3 Individual Daily Trends (Sales, Purchases, Expenses) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Chart 3: Sales Trend */}
          <div className="p-5 bg-white rounded-xl border border-slate-200/80 shadow-xs">
            <div className="mb-3">
              <h3 className="text-sm font-bold text-slate-900">Sales Trend</h3>
              <p className="text-xs text-slate-500">Daily gross revenue curve (Last 7 Days)</p>
            </div>
            <div className="h-44 w-full">
              {charts?.salesLast7Days && charts.salesLast7Days.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={charts.salesLast7Days}>
                    <defs>
                      <linearGradient id="salesTrendGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f8fafc" />
                    <XAxis dataKey="date" tickFormatter={formatDate} stroke="#cbd5e1" fontSize={10} />
                    <YAxis stroke="#cbd5e1" fontSize={10} tickFormatter={(v) => `₹${v}`} width={45} />
                    <Tooltip
                      formatter={(val: unknown) => [formatCurrency(Number(val)), 'Sales']}
                      labelFormatter={(lbl) => formatDate(String(lbl))}
                    />
                    <Area
                      type="monotone"
                      dataKey="amount"
                      stroke="#6366f1"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#salesTrendGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">No data</div>
              )}
            </div>
          </div>

          {/* Chart 4: Purchase Trend */}
          <div className="p-5 bg-white rounded-xl border border-slate-200/80 shadow-xs">
            <div className="mb-3">
              <h3 className="text-sm font-bold text-slate-900">Purchase Trend</h3>
              <p className="text-xs text-slate-500">Daily procurement spending (Last 7 Days)</p>
            </div>
            <div className="h-44 w-full">
              {charts?.purchasesLast7Days && charts.purchasesLast7Days.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={charts.purchasesLast7Days}>
                    <defs>
                      <linearGradient id="purchTrendGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f8fafc" />
                    <XAxis dataKey="date" tickFormatter={formatDate} stroke="#cbd5e1" fontSize={10} />
                    <YAxis stroke="#cbd5e1" fontSize={10} tickFormatter={(v) => `₹${v}`} width={45} />
                    <Tooltip
                      formatter={(val: unknown) => [formatCurrency(Number(val)), 'Purchases']}
                      labelFormatter={(lbl) => formatDate(String(lbl))}
                    />
                    <Area
                      type="monotone"
                      dataKey="amount"
                      stroke="#0ea5e9"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#purchTrendGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">No data</div>
              )}
            </div>
          </div>

          {/* Chart 5: Expense Trend */}
          <div className="p-5 bg-white rounded-xl border border-slate-200/80 shadow-xs">
            <div className="mb-3">
              <h3 className="text-sm font-bold text-slate-900">Expense Trend</h3>
              <p className="text-xs text-slate-500">Daily operational overhead (Last 7 Days)</p>
            </div>
            <div className="h-44 w-full">
              {charts?.expensesLast7Days && charts.expensesLast7Days.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={charts.expensesLast7Days}>
                    <defs>
                      <linearGradient id="expTrendGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f8fafc" />
                    <XAxis dataKey="date" tickFormatter={formatDate} stroke="#cbd5e1" fontSize={10} />
                    <YAxis stroke="#cbd5e1" fontSize={10} tickFormatter={(v) => `₹${v}`} width={45} />
                    <Tooltip
                      formatter={(val: unknown) => [formatCurrency(Number(val)), 'Expenses']}
                      labelFormatter={(lbl) => formatDate(String(lbl))}
                    />
                    <Area
                      type="monotone"
                      dataKey="amount"
                      stroke="#f43f5e"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#expTrendGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">No data</div>
              )}
            </div>
          </div>
        </div>

        {/* Row 3: Chart 6 - Top Products */}
        <div className="p-5 bg-white rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Top Selling Products</h3>
              <p className="text-xs text-slate-500">Highest velocity inventory items by quantity sold</p>
            </div>
          </div>

          <div className="h-60 w-full">
            {charts?.topSellingProducts && charts.topSellingProducts.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.topSellingProducts} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis type="number" stroke="#94a3b8" fontSize={11} />
                  <YAxis type="category" dataKey="productName" stroke="#94a3b8" fontSize={11} width={150} />
                  <Tooltip
                    formatter={(val: unknown, name: unknown) => [
                      name === 'Units Sold' ? `${val} units` : formatCurrency(Number(val)),
                      String(name),
                    ]}
                  />
                  <Legend />
                  <Bar dataKey="totalQuantitySold" name="Units Sold" fill="#6366f1" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="totalRevenue" name="Revenue Generated" fill="#0ea5e9" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No product transactions recorded yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 4 OPERATIONAL REAL-DATA SECTIONS                         */}
      {/* ======================================================== */}
      <div className="space-y-6">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Live Operational Streams</h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Section 1: Low Stock Products */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <h3 className="text-sm font-bold text-slate-900">Low Stock Alert</h3>
              </div>
              <Link to="/stock" className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1">
                <span>View Inventory</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-100 text-slate-500 font-semibold uppercase">
                    <th className="py-2.5 px-4">Product</th>
                    <th className="py-2.5 px-4">Category</th>
                    <th className="py-2.5 px-4 text-right">Stock</th>
                    <th className="py-2.5 px-4 text-right">Min</th>
                    <th className="py-2.5 px-4 text-center">Status</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {lowStockProducts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-1 opacity-70" />
                        <span>All products safely above minimum thresholds.</span>
                      </td>
                    </tr>
                  ) : (
                    lowStockProducts.map((p) => (
                      <tr key={p.productId} className="hover:bg-slate-50/60 transition">
                        <td className="py-2.5 px-4">
                          <p className="font-semibold text-slate-900">{p.productName}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{p.sku}</p>
                        </td>
                        <td className="py-2.5 px-4 text-slate-500">{p.categoryName || '-'}</td>
                        <td className="py-2.5 px-4 text-right font-bold text-amber-600">{p.currentStock}</td>
                        <td className="py-2.5 px-4 text-right text-slate-400">{p.minimumStock}</td>
                        <td className="py-2.5 px-4 text-center">
                          <Badge variant={p.currentStock <= 0 ? 'danger' : 'warning'}>
                            {p.currentStock <= 0 ? 'OUT' : 'LOW'}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <Link
                            to="/purchases/create"
                            className="inline-flex items-center text-[11px] font-semibold text-indigo-600 hover:text-indigo-800"
                          >
                            Restock
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 2: Recent Sales */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">Recent Sales</h3>
              </div>
              <Link to="/sales" className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1">
                <span>All Sales</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-100 text-slate-500 font-semibold uppercase">
                    <th className="py-2.5 px-4">Invoice #</th>
                    <th className="py-2.5 px-4">Customer</th>
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4 text-right">Total</th>
                    <th className="py-2.5 px-4 text-center">Status</th>
                    <th className="py-2.5 px-4 text-right">View</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {recentSales.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        No sales transactions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    recentSales.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50/60 transition">
                        <td className="py-2.5 px-4 font-semibold text-slate-900">{s.invoiceNumber}</td>
                        <td className="py-2.5 px-4 text-slate-600 truncate max-w-[120px]">{s.customerName}</td>
                        <td className="py-2.5 px-4 text-slate-500">{s.saleDate}</td>
                        <td className="py-2.5 px-4 text-right font-bold text-emerald-700">
                          {formatCurrency(s.grandTotal)}
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <Badge variant={s.paymentStatus === 'PAID' ? 'success' : s.paymentStatus === 'PARTIAL' ? 'warning' : 'danger'}>
                            {s.paymentStatus}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <Link to={`/sales/${s.id}`} className="text-slate-400 hover:text-indigo-600 inline-flex items-center">
                            <Eye className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 3: Recent Purchases */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-cyan-600" />
                <h3 className="text-sm font-bold text-slate-900">Recent Purchases</h3>
              </div>
              <Link to="/purchases" className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1">
                <span>All Purchases</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-100 text-slate-500 font-semibold uppercase">
                    <th className="py-2.5 px-4">Invoice #</th>
                    <th className="py-2.5 px-4">Supplier</th>
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4 text-right">Total</th>
                    <th className="py-2.5 px-4 text-center">Status</th>
                    <th className="py-2.5 px-4 text-right">View</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {recentPurchases.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        No purchase invoices recorded yet.
                      </td>
                    </tr>
                  ) : (
                    recentPurchases.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/60 transition">
                        <td className="py-2.5 px-4 font-semibold text-slate-900">{p.invoiceNumber}</td>
                        <td className="py-2.5 px-4 text-slate-600 truncate max-w-[120px]">{p.supplierName}</td>
                        <td className="py-2.5 px-4 text-slate-500">{p.purchaseDate}</td>
                        <td className="py-2.5 px-4 text-right font-bold text-indigo-700">
                          {formatCurrency(p.grandTotal)}
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <Badge variant={p.paymentStatus === 'PAID' ? 'success' : p.paymentStatus === 'PARTIAL' ? 'warning' : 'danger'}>
                            {p.paymentStatus}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <Link to={`/purchases/${p.id}`} className="text-slate-400 hover:text-indigo-600 inline-flex items-center">
                            <Eye className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 4: Recent Payments */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">Recent Payments</h3>
              </div>
              <Link to="/reports" className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1">
                <span>View Ledgers</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-100 text-slate-500 font-semibold uppercase">
                    <th className="py-2.5 px-4">Payment #</th>
                    <th className="py-2.5 px-4">Method</th>
                    <th className="py-2.5 px-4">Reference</th>
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4 text-right">Amount</th>
                    <th className="py-2.5 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {recentPayments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        No payment ledger transactions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    recentPayments.map((pay) => (
                      <tr key={pay.id} className="hover:bg-slate-50/60 transition">
                        <td className="py-2.5 px-4 font-semibold text-slate-900 font-mono text-[11px]">
                          {pay.paymentNumber}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600">
                          <span className="px-2 py-0.5 rounded-sm bg-slate-100 text-[10px] font-semibold text-slate-700">
                            {pay.paymentMethod}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-slate-600 truncate max-w-[120px]">
                          {pay.referenceLabel || pay.referenceType}
                        </td>
                        <td className="py-2.5 px-4 text-slate-500">{pay.paymentDate}</td>
                        <td className="py-2.5 px-4 text-right font-bold text-emerald-700">
                          {formatCurrency(pay.amount)}
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <Badge variant={pay.status === 'PAID' ? 'success' : 'neutral'}>
                            {pay.status}
                          </Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// SKELETON LOADER COMPONENT
// ==========================================
const DashboardSkeleton: React.FC = () => {
  return (
    <div className="space-y-8 animate-pulse pb-12">
      {/* Header skeleton */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200/80">
        <div className="space-y-2">
          <div className="h-7 w-56 bg-slate-200 rounded-lg" />
          <div className="h-4 w-96 bg-slate-100 rounded-lg" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-24 bg-slate-200 rounded-lg" />
          <div className="h-9 w-32 bg-slate-200 rounded-lg" />
        </div>
      </div>

      {/* 8 Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="p-4 bg-white rounded-xl border border-slate-200/80 space-y-3">
            <div className="flex justify-between items-center">
              <div className="h-3 w-20 bg-slate-200 rounded" />
              <div className="w-8 h-8 rounded-lg bg-slate-100" />
            </div>
            <div className="h-7 w-28 bg-slate-300 rounded" />
            <div className="h-3 w-36 bg-slate-100 rounded" />
          </div>
        ))}
      </div>

      {/* Charts Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 bg-white rounded-xl border border-slate-200/80 space-y-4">
          <div className="h-5 w-44 bg-slate-200 rounded" />
          <div className="h-64 bg-slate-100 rounded-xl" />
        </div>
        <div className="p-5 bg-white rounded-xl border border-slate-200/80 space-y-4">
          <div className="h-5 w-44 bg-slate-200 rounded" />
          <div className="h-64 bg-slate-100 rounded-xl" />
        </div>
      </div>

      {/* Sections Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 bg-white rounded-xl border border-slate-200/80 space-y-4">
          <div className="h-5 w-36 bg-slate-200 rounded" />
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-10 bg-slate-100 rounded-lg" />
            ))}
          </div>
        </div>
        <div className="p-5 bg-white rounded-xl border border-slate-200/80 space-y-4">
          <div className="h-5 w-36 bg-slate-200 rounded" />
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-10 bg-slate-100 rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
