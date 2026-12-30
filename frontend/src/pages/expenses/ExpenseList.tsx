import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Receipt,
  Plus,
  RefreshCw,
  Layers,
  Edit2,
  Trash2,
  TrendingUp,
  Activity,
  Calendar,
  AlertCircle,
  User,
  Hash,
  Filter,
} from 'lucide-react';
import expenseService from '../../services/expenseService';
import type {
  Expense,
  ExpenseCategory,
  ExpenseFilterParams,
  ExpenseSummary,
  PageResponse,
  PaymentMethod,
} from '../../types';
import { Table, type Column } from '../../components/common/Table';
import Pagination from '../../components/common/Pagination';
import Badge from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate } from '../../utils';
import ExpenseModal from './ExpenseModal';
import ExpenseCategoryModal from './ExpenseCategoryModal';

export const ExpenseList: React.FC = () => {
  const { success, error: toastError } = useToast();

  // Data states
  const [expensePage, setExpensePage] = useState<PageResponse<Expense> | null>(null);
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [summary, setSummary] = useState<ExpenseSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters & Pagination
  const [search, setSearch] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('expenseDate');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(10);

  // Modals state
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState<boolean>(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState<boolean>(false);

  // Delete confirmation
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);
  const [forceDelete, setForceDelete] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Fetch categories
  const fetchCategories = useCallback(async () => {
    try {
      const data = await expenseService.getCategories();
      setCategories(data);
    } catch (err) {
      console.error('Failed to load expense categories', err);
    }
  }, []);

  // Fetch financial summary metrics
  const fetchSummary = useCallback(async () => {
    try {
      const data = await expenseService.getExpenseSummary({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setSummary(data);
    } catch (err) {
      console.error('Failed to load expense summary', err);
    }
  }, [startDate, endDate]);

  // Fetch paginated expenses
  const fetchExpenses = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const params: ExpenseFilterParams = {
        page,
        size: pageSize,
        sort: `${sortBy},${sortDirection}`,
        active: true,
      };

      if (search.trim()) params.search = search.trim();
      if (selectedCategory) params.categoryId = Number(selectedCategory);
      if (selectedPaymentMethod) params.paymentMethod = selectedPaymentMethod;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const data = await expenseService.getExpenses(params);
      setExpensePage(data);
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        'Failed to load expenses. Please check backend connectivity.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, sortBy, sortDirection, search, selectedCategory, selectedPaymentMethod, startDate, endDate]);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  // Handle delete execution
  const handleConfirmDelete = async () => {
    if (!expenseToDelete) return;
    setIsDeleting(true);

    try {
      await expenseService.deleteExpense(expenseToDelete.id, forceDelete);
      success(
        forceDelete
          ? `Expense #${expenseToDelete.id} permanently deleted`
          : `Expense #${expenseToDelete.id} deactivated successfully`
      );
      setExpenseToDelete(null);
      setForceDelete(false);
      fetchExpenses();
      fetchSummary();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to remove expense';
      toastError(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  // Open modal for new expense
  const handleOpenCreateModal = () => {
    setEditingExpense(null);
    setIsExpenseModalOpen(true);
  };

  // Open modal for editing
  const handleOpenEditModal = (expense: Expense) => {
    setEditingExpense(expense);
    setIsExpenseModalOpen(true);
  };

  // Quick Date Filter Presets
  const applyDatePreset = (preset: 'THIS_MONTH' | 'LAST_30_DAYS' | 'THIS_YEAR' | 'ALL_TIME') => {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    if (preset === 'ALL_TIME') {
      setStartDate('');
      setEndDate('');
      setPage(0);
      return;
    }

    if (preset === 'THIS_MONTH') {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
      setStartDate(firstDay);
      setEndDate(todayStr);
      setPage(0);
      return;
    }

    if (preset === 'LAST_30_DAYS') {
      const past = new Date();
      past.setDate(past.getDate() - 30);
      setStartDate(past.toISOString().split('T')[0]);
      setEndDate(todayStr);
      setPage(0);
      return;
    }

    if (preset === 'THIS_YEAR') {
      const firstDay = new Date(today.getFullYear(), 0, 1).toISOString().split('T')[0];
      setStartDate(firstDay);
      setEndDate(todayStr);
      setPage(0);
      return;
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setSelectedCategory('');
    setSelectedPaymentMethod('');
    setStartDate('');
    setEndDate('');
    setPage(0);
  };

  const hasActiveFilters = Boolean(
    search || selectedCategory || selectedPaymentMethod || startDate || endDate
  );

  // Compute metrics from summary or fallback
  const metrics = useMemo(() => {
    const totalAmount = summary?.totalExpenses ?? (expensePage?.content.reduce((sum, e) => sum + (e.amount || 0), 0) ?? 0);
    const totalCount = summary?.totalCount ?? (expensePage?.totalElements ?? 0);
    const avgExpense = totalCount > 0 ? totalAmount / totalCount : 0;

    // Top Category
    const topCat = summary?.categoryBreakdowns && summary.categoryBreakdowns.length > 0
      ? summary.categoryBreakdowns[0]
      : null;

    return {
      totalAmount,
      totalCount,
      avgExpense,
      topCatName: topCat?.categoryName ?? 'N/A',
      topCatAmount: topCat?.totalAmount ?? 0,
      topCatPct: topCat?.percentageOfTotal ?? 0,
    };
  }, [summary, expensePage]);

  // Payment method badge styling
  const renderPaymentBadge = (method: PaymentMethod | string) => {
    switch (method) {
      case 'CASH':
        return <Badge variant="success">Cash</Badge>;
      case 'UPI':
        return <Badge variant="info">UPI</Badge>;
      case 'BANK_TRANSFER':
        return <Badge variant="info">Bank Transfer</Badge>;
      case 'CARD':
        return <Badge variant="warning">Card</Badge>;
      case 'CREDIT':
        return <Badge variant="neutral">Credit</Badge>;
      default:
        return <Badge variant="neutral">{method}</Badge>;
    }
  };

  // Table columns definition
  const columns: Column<Expense>[] = [
    {
      key: 'expenseDate',
      header: 'Date & Recorded By',
      sortable: true,
      render: (expense) => (
        <div className="space-y-1">
          <div className="flex items-center space-x-1.5 font-semibold text-xs text-slate-900">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>{formatDate(expense.expenseDate)}</span>
          </div>
          <div className="flex items-center space-x-1 text-[11px] text-slate-500">
            <User className="w-3 h-3 text-slate-400" />
            <span>By: <span className="font-medium text-slate-700">{expense.createdBy || 'System'}</span></span>
          </div>
        </div>
      ),
    },
    {
      key: 'categoryName',
      header: 'Category',
      sortable: false,
      render: (expense) => (
        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
          <Layers className="w-3 h-3 mr-1 text-indigo-500" />
          {expense.categoryName}
        </span>
      ),
    },
    {
      key: 'description',
      header: 'Description & Reference',
      sortable: false,
      render: (expense) => (
        <div className="min-w-0 max-w-xs space-y-1">
          <p className="text-xs font-medium text-slate-800 line-clamp-2">
            {expense.description || <span className="text-slate-400 italic">No description provided</span>}
          </p>
          {expense.referenceNumber && (
            <div className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded font-mono text-[10px] bg-slate-100 text-slate-600 border border-slate-200">
              <Hash className="w-3 h-3 text-slate-400" />
              <span>Ref: {expense.referenceNumber}</span>
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'paymentMethod',
      header: 'Payment Mode',
      sortable: false,
      render: (expense) => renderPaymentBadge(expense.paymentMethod),
    },
    {
      key: 'amount',
      header: 'Amount',
      sortable: true,
      render: (expense) => (
        <div className="font-bold text-sm text-slate-900">
          {formatCurrency(expense.amount)}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      sortable: false,
      render: (expense) => (
        <div className="flex items-center space-x-1.5">
          <button
            type="button"
            onClick={() => handleOpenEditModal(expense)}
            title="Edit Expense"
            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setExpenseToDelete(expense);
              setForceDelete(false);
            }}
            title="Delete Expense"
            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-gradient-to-br from-rose-500 to-red-600 text-white rounded-2xl shadow-sm">
              <Receipt className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Expense Management</h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Record operating costs, track overhead, and analyze category expenditures
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => {
              fetchExpenses();
              fetchSummary();
            }}
            disabled={isLoading}
            className="inline-flex items-center space-x-2 px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition shadow-xs disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-indigo-600' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCategoryModalOpen(true)}
            className="inline-flex items-center space-x-2 px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition shadow-xs"
          >
            <Layers className="w-3.5 h-3.5 text-indigo-600" />
            <span>Manage Categories</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="inline-flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 shadow-sm shadow-indigo-600/30 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Record Expense</span>
          </button>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Expenses */}
        <div className="p-4.5 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Expenses
            </span>
            <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {formatCurrency(metrics.totalAmount)}
          </div>
          <div className="mt-1 flex items-center space-x-1.5 text-xs text-slate-500">
            <span className="font-semibold text-slate-700">{metrics.totalCount}</span>
            <span>total transactions logged</span>
          </div>
        </div>

        {/* Top Spending Category */}
        <div className="p-4.5 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Top Category
            </span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-indigo-600 truncate">
            {metrics.topCatName}
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span>{formatCurrency(metrics.topCatAmount)}</span>
            <span className="font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
              {metrics.topCatPct}% of total
            </span>
          </div>
        </div>

        {/* Average Expense */}
        <div className="p-4.5 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Average Cost
            </span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {formatCurrency(metrics.avgExpense)}
          </div>
          <p className="mt-1 text-xs text-slate-500">Average ticket per expense voucher</p>
        </div>

        {/* Active Categories */}
        <div className="p-4.5 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Categories
            </span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{categories.length}</div>
          <p className="mt-1 text-xs text-slate-500">Configured operational cost centers</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-3.5">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
          {/* Search Box */}
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Filter className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Search expenses by keyword, note, reference # or user..."
              className="w-full pl-9 pr-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
            />
          </div>

          {/* Category Filter */}
          <div className="w-full lg:w-48">
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setPage(0);
              }}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Payment Method Filter */}
          <div className="w-full lg:w-44">
            <select
              value={selectedPaymentMethod}
              onChange={(e) => {
                setSelectedPaymentMethod(e.target.value);
                setPage(0);
              }}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
            >
              <option value="">All Payment Modes</option>
              <option value="CASH">Cash</option>
              <option value="UPI">UPI</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="CARD">Card</option>
              <option value="CREDIT">Credit</option>
            </select>
          </div>

          {/* Date Range Start & End */}
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(0);
              }}
              title="Start Date"
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 bg-white"
            />
            <span className="text-slate-400 text-xs">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(0);
              }}
              title="End Date"
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 bg-white"
            />
          </div>

          {/* Reset Filters */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-rose-600 bg-slate-100 hover:bg-rose-50 rounded-xl transition flex-shrink-0"
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Quick Date Range Pills */}
        <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-slate-100">
          <span className="text-[11px] font-semibold text-slate-500">Quick Range:</span>
          <button
            type="button"
            onClick={() => applyDatePreset('THIS_MONTH')}
            className="px-2 py-1 text-[11px] font-medium bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 rounded-lg transition"
          >
            This Month
          </button>
          <button
            type="button"
            onClick={() => applyDatePreset('LAST_30_DAYS')}
            className="px-2 py-1 text-[11px] font-medium bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 rounded-lg transition"
          >
            Last 30 Days
          </button>
          <button
            type="button"
            onClick={() => applyDatePreset('THIS_YEAR')}
            className="px-2 py-1 text-[11px] font-medium bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 rounded-lg transition"
          >
            This Year
          </button>
          <button
            type="button"
            onClick={() => applyDatePreset('ALL_TIME')}
            className="px-2 py-1 text-[11px] font-medium bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 rounded-lg transition"
          >
            All Time
          </button>
        </div>
      </div>

      {/* Main Table Content */}
      {errorMessage ? (
        <ErrorState message={errorMessage} onRetry={fetchExpenses} />
      ) : !isLoading && (!expensePage || expensePage.content.length === 0) ? (
        <EmptyState
          title="No expenses found"
          description={
            hasActiveFilters
              ? 'Try modifying your search keywords or date range filters.'
              : 'Start logging overhead and operating expenses by clicking "Record Expense" above.'
          }
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <Table
            columns={columns}
            data={expensePage?.content || []}
            keyExtractor={(item) => item.id}
            isLoading={isLoading}
            sortBy={sortBy}
            sortDirection={sortDirection}
            onSort={(key) => {
              if (sortBy === key) {
                setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
              } else {
                setSortBy(key);
                setSortDirection('asc');
              }
            }}
          />

          {expensePage && expensePage.totalElements > 0 && (
            <div className="px-6 py-4 border-t border-slate-100">
              <Pagination
                currentPage={page}
                totalPages={expensePage.totalPages}
                totalElements={expensePage.totalElements}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={(newSize) => {
                  setPageSize(newSize);
                  setPage(0);
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Expense Modal (Add / Edit) */}
      <ExpenseModal
        isOpen={isExpenseModalOpen}
        expense={editingExpense}
        categories={categories}
        onClose={() => setIsExpenseModalOpen(false)}
        onSaved={() => {
          fetchExpenses();
          fetchSummary();
        }}
        onOpenManageCategories={() => {
          setIsExpenseModalOpen(false);
          setIsCategoryModalOpen(true);
        }}
      />

      {/* Category Management Modal */}
      <ExpenseCategoryModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        onCategoriesChanged={() => {
          fetchCategories();
          fetchExpenses();
          fetchSummary();
        }}
      />

      {/* Delete / Deactivate Expense Confirmation Dialog */}
      {expenseToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-md p-6 bg-white rounded-2xl shadow-xl border border-slate-100">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2.5 rounded-full bg-rose-100 text-rose-600">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900">
                Remove Expense Record
              </h3>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              Are you sure you want to remove expense #{expenseToDelete.id} of{' '}
              <span className="font-bold text-slate-900">{formatCurrency(expenseToDelete.amount)}</span>{' '}
              ({expenseToDelete.categoryName})?
            </p>

            <div className="mt-4 p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <label className="flex items-start space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={forceDelete}
                  onChange={(e) => setForceDelete(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                />
                <span className="text-xs text-slate-700">
                  <span className="font-semibold text-rose-700">Permanent Hard Delete</span> (Completely removes this record from database instead of soft-deactivation).
                </span>
              </label>
            </div>

            <div className="mt-6 flex items-center justify-end space-x-3">
              <button
                type="button"
                onClick={() => setExpenseToDelete(null)}
                disabled={isDeleting}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 disabled:opacity-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition shadow-sm disabled:opacity-50"
              >
                {isDeleting && (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                )}
                <span>{forceDelete ? 'Delete Permanently' : 'Deactivate Expense'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExpenseList;
