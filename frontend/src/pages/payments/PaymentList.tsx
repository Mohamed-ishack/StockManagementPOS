import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  CreditCard,
  Plus,
  RefreshCw,
  Eye,
  RotateCcw,
  ArrowDownLeft,
  ArrowUpRight,
  DollarSign,
  TrendingUp,
  Receipt,
  Scale,
} from 'lucide-react';
import paymentService from '../../services/paymentService';
import type {
  PaymentResponse,
  PaymentFilterParams,
  PageResponse,
  PaymentMethod,
  PaymentStatus,
} from '../../types';
import { Table, type Column } from '../../components/common/Table';
import Pagination from '../../components/common/Pagination';
import FilterBar from '../../components/common/FilterBar';
import Badge from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, formatDate } from '../../utils';
import RecordPaymentModal from './RecordPaymentModal';
import PaymentDetailModal from './PaymentDetailModal';
import RefundModal from './RefundModal';

export const PaymentList: React.FC = () => {
  const { hasRole } = useAuth();
  const isAdmin = hasRole('ADMIN');

  // Data states
  const [paymentPage, setPaymentPage] = useState<PageResponse<PaymentResponse> | null>(null);
  const [allPayments, setAllPayments] = useState<PaymentResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters & Pagination
  const [search, setSearch] = useState<string>('');
  const [referenceTypeFilter, setReferenceTypeFilter] = useState<string>('');
  const [methodFilter, setMethodFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('paymentDate');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(10);

  // Modals state
  const [isRecordModalOpen, setIsRecordModalOpen] = useState<boolean>(false);
  const [detailPayment, setDetailPayment] = useState<PaymentResponse | null>(null);
  const [paymentToRefund, setPaymentToRefund] = useState<PaymentResponse | null>(null);

  // Fetch full payments catalog for overview KPIs
  const fetchAllPayments = useCallback(async () => {
    try {
      const data = await paymentService.getAllPayments();
      setAllPayments(data);
    } catch (err) {
      console.error('Failed to load full payments catalog', err);
    }
  }, []);

  // Fetch paginated payments for the data table
  const fetchPayments = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const params: PaymentFilterParams = {
        page,
        size: pageSize,
        sort: `${sortBy},${sortDirection}`,
      };

      if (search.trim()) params.search = search.trim();
      if (referenceTypeFilter) params.referenceType = referenceTypeFilter;
      if (methodFilter) params.paymentMethod = methodFilter as PaymentMethod;
      if (statusFilter) params.status = statusFilter as PaymentStatus;

      const data = await paymentService.getPayments(params);
      setPaymentPage(data);
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        'Failed to load payment history. Please check server connectivity.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, sortBy, sortDirection, search, referenceTypeFilter, methodFilter, statusFilter]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  useEffect(() => {
    fetchAllPayments();
  }, [fetchAllPayments]);

  // Financial KPI calculations
  const metrics = useMemo(() => {
    let inflow = 0;
    let outflow = 0;
    let refunded = 0;

    allPayments.forEach((p) => {
      const isRefund = p.status === 'REFUNDED';
      if (isRefund) {
        refunded += p.amount;
        return;
      }

      if (p.referenceType === 'CUSTOMER_BALANCE' || p.referenceType === 'SALE') {
        inflow += p.amount;
      } else {
        outflow += p.amount;
      }
    });

    const net = inflow - outflow;
    return {
      totalCount: allPayments.length,
      inflow,
      outflow,
      net,
      refunded,
    };
  }, [allPayments]);

  const handleSort = (columnKey: string) => {
    if (sortBy === columnKey) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(columnKey);
      setSortDirection('asc');
    }
    setPage(0);
  };

  const handleResetFilters = () => {
    setSearch('');
    setReferenceTypeFilter('');
    setMethodFilter('');
    setStatusFilter('');
    setSortBy('paymentDate');
    setSortDirection('desc');
    setPage(0);
  };

  const hasActiveFilters = Boolean(
    search || referenceTypeFilter || methodFilter || statusFilter
  );

  const handlePaymentRecorded = () => {
    fetchPayments();
    fetchAllPayments();
  };

  const handleRefundCompleted = () => {
    fetchPayments();
    fetchAllPayments();
  };

  // Table columns definition
  const columns: Column<PaymentResponse>[] = [
    {
      key: 'paymentNumber',
      header: 'Payment #',
      sortable: true,
      render: (payment) => {
        const isInflow =
          payment.referenceType === 'CUSTOMER_BALANCE' ||
          payment.referenceType === 'SALE';

        return (
          <div className="flex items-center space-x-3">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                payment.status === 'REFUNDED'
                  ? 'bg-rose-50 text-rose-600 border border-rose-100'
                  : isInflow
                  ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                  : 'bg-indigo-50 text-indigo-600 border border-indigo-100'
              }`}
            >
              {isInflow ? (
                <ArrowDownLeft className="w-4 h-4" />
              ) : (
                <ArrowUpRight className="w-4 h-4" />
              )}
            </div>
            <div>
              <button
                type="button"
                onClick={() => setDetailPayment(payment)}
                className="font-mono font-bold text-xs text-indigo-600 hover:text-indigo-800 transition"
              >
                {payment.paymentNumber}
              </button>
              <div className="text-[11px] text-slate-400">
                {formatDate(payment.paymentDate)}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'reference',
      header: 'Reference & Partner',
      render: (payment) => {
        const typeLabels: Record<string, string> = {
          CUSTOMER_BALANCE: 'Customer Dues',
          SALE: 'Sale Invoice',
          SUPPLIER_BALANCE: 'Supplier Payables',
          PURCHASE: 'Purchase Order',
          EXPENSE: 'Operating Expense',
        };

        return (
          <div className="space-y-0.5">
            <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
              {typeLabels[payment.referenceType] || payment.referenceType}
            </span>
            <div className="font-medium text-xs text-slate-900 truncate max-w-[200px]">
              {payment.referenceLabel || `#${payment.referenceId}`}
            </div>
          </div>
        );
      },
    },
    {
      key: 'paymentMethod',
      header: 'Method',
      align: 'center',
      render: (payment) => (
        <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-slate-700">
          {payment.paymentMethod}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      sortable: true,
      render: (payment) => {
        const isInflow =
          payment.referenceType === 'CUSTOMER_BALANCE' ||
          payment.referenceType === 'SALE';
        const isRefunded = payment.status === 'REFUNDED';

        return (
          <div className="text-right">
            <span
              className={`font-bold text-xs ${
                isRefunded
                  ? 'line-through text-slate-400'
                  : isInflow
                  ? 'text-emerald-700'
                  : 'text-indigo-700'
              }`}
            >
              {isInflow ? '+' : '-'} {formatCurrency(payment.amount)}
            </span>
          </div>
        );
      },
    },
    {
      key: 'transactionId',
      header: 'Transaction ID',
      render: (payment) => (
        <span className="font-mono text-xs text-slate-600">
          {payment.transactionId || '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      render: (payment) => (
        <Badge
          variant={
            payment.status === 'PAID'
              ? 'success'
              : payment.status === 'REFUNDED'
              ? 'danger'
              : payment.status === 'PARTIAL'
              ? 'warning'
              : 'info'
          }
          size="sm"
        >
          {payment.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (payment) => (
        <div className="flex items-center justify-end space-x-1">
          <button
            type="button"
            onClick={() => setDetailPayment(payment)}
            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
            title="View Details"
            aria-label={`View details for ${payment.paymentNumber}`}
          >
            <Eye className="w-4 h-4" />
          </button>

          {isAdmin && payment.status !== 'REFUNDED' && (
            <button
              type="button"
              onClick={() => setPaymentToRefund(payment)}
              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
              title="Refund Payment"
              aria-label={`Refund ${payment.paymentNumber}`}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-100">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Payment Management</h1>
              <p className="text-xs text-slate-500">
                Unified payments, receivables, and payables ledger
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={() => {
              fetchPayments();
              fetchAllPayments();
            }}
            disabled={isLoading}
            className="inline-flex items-center space-x-1.5 px-3 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:text-slate-900 transition shadow-2xs disabled:opacity-60"
            title="Refresh list"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setIsRecordModalOpen(true)}
            className="inline-flex items-center space-x-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 transition shadow-sm shadow-indigo-200"
          >
            <Plus className="w-4 h-4" />
            <span>Record Payment</span>
          </button>
        </div>
      </div>

      {/* Financial KPI Overview Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Inflow */}
        <div className="bg-white p-4.5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Collections</p>
            <h3 className="text-xl font-bold text-emerald-700 mt-1">
              {formatCurrency(metrics.inflow)}
            </h3>
            <p className="text-[11px] text-emerald-600/80 mt-0.5 flex items-center gap-0.5">
              <ArrowDownLeft className="w-3 h-3" /> Customer & Sales Inflow
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        {/* Total Outflow */}
        <div className="bg-white p-4.5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Disbursements</p>
            <h3 className="text-xl font-bold text-indigo-700 mt-1">
              {formatCurrency(metrics.outflow)}
            </h3>
            <p className="text-[11px] text-indigo-600/80 mt-0.5 flex items-center gap-0.5">
              <ArrowUpRight className="w-3 h-3" /> Supplier & Expenses
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        {/* Net Flow */}
        <div className="bg-white p-4.5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Net Balance Flow</p>
            <h3
              className={`text-xl font-bold mt-1 ${
                metrics.net >= 0 ? 'text-slate-900' : 'text-rose-700'
              }`}
            >
              {formatCurrency(metrics.net)}
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Inflow minus Outflow</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600">
            <Scale className="w-5 h-5" />
          </div>
        </div>

        {/* Total Transactions */}
        <div className="bg-white p-4.5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Ledger Count</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{metrics.totalCount}</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Logged transactions</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
            <Receipt className="w-5 h-5" />
          </div>
        </div>

        {/* Refunded Amount */}
        <div className="bg-white p-4.5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Reversals & Refunds</p>
            <h3 className="text-xl font-bold text-rose-700 mt-1">
              {formatCurrency(metrics.refunded)}
            </h3>
            <p className="text-[11px] text-rose-600/80 mt-0.5">Total reversed volume</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600">
            <RotateCcw className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <FilterBar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(0);
        }}
        searchPlaceholder="Search payment #, transaction ID, reference label, or notes..."
        hasActiveFilters={hasActiveFilters}
        onReset={handleResetFilters}
      >
        {/* Reference Type Dropdown */}
        <select
          value={referenceTypeFilter}
          onChange={(e) => {
            setReferenceTypeFilter(e.target.value);
            setPage(0);
          }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
        >
          <option value="">All References</option>
          <option value="CUSTOMER_BALANCE">Customer Balance</option>
          <option value="SALE">Sale Invoice</option>
          <option value="SUPPLIER_BALANCE">Supplier Balance</option>
          <option value="PURCHASE">Purchase Order</option>
          <option value="EXPENSE">Expense</option>
        </select>

        {/* Payment Method Dropdown */}
        <select
          value={methodFilter}
          onChange={(e) => {
            setMethodFilter(e.target.value);
            setPage(0);
          }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
        >
          <option value="">All Methods</option>
          <option value="CASH">Cash</option>
          <option value="UPI">UPI</option>
          <option value="CARD">Card</option>
          <option value="BANK_TRANSFER">Bank Transfer</option>
          <option value="CREDIT">Credit</option>
        </select>

        {/* Status Dropdown */}
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(0);
          }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
        >
          <option value="">All Statuses</option>
          <option value="PAID">Paid</option>
          <option value="PARTIAL">Partial</option>
          <option value="PENDING">Pending</option>
          <option value="REFUNDED">Refunded</option>
        </select>
      </FilterBar>

      {/* Main Content Area */}
      {errorMessage ? (
        <ErrorState
          title="Failed to Load Payments"
          message={errorMessage}
          onRetry={fetchPayments}
        />
      ) : !isLoading && paymentPage && paymentPage.content.length === 0 ? (
        <EmptyState
          title={hasActiveFilters ? 'No Matching Payments Found' : 'No Payments Recorded Yet'}
          description={
            hasActiveFilters
              ? 'Try modifying your filter settings or search query.'
              : 'Record customer collections, supplier payouts, or expense disbursements to begin tracking your financial ledger.'
          }
          icon={<CreditCard className="w-10 h-10 stroke-[1.5]" />}
          actionLabel={hasActiveFilters ? 'Reset Filters' : 'Record First Payment'}
          onAction={hasActiveFilters ? handleResetFilters : () => setIsRecordModalOpen(true)}
        />
      ) : (
        <div className="space-y-4">
          <Table<PaymentResponse>
            columns={columns}
            data={paymentPage ? paymentPage.content : []}
            keyExtractor={(payment) => payment.id}
            sortBy={sortBy}
            sortDirection={sortDirection}
            onSort={handleSort}
            isLoading={isLoading}
          />

          {paymentPage && paymentPage.totalPages > 1 && (
            <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
              <Pagination
                currentPage={paymentPage.number}
                totalPages={paymentPage.totalPages}
                totalElements={paymentPage.totalElements}
                pageSize={pageSize}
                onPageChange={(newPage) => setPage(newPage)}
                onPageSizeChange={(newSize) => {
                  setPageSize(newSize);
                  setPage(0);
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <RecordPaymentModal
        isOpen={isRecordModalOpen}
        onClose={() => setIsRecordModalOpen(false)}
        onPaymentRecorded={handlePaymentRecorded}
      />

      <PaymentDetailModal
        isOpen={Boolean(detailPayment)}
        payment={detailPayment}
        onClose={() => setDetailPayment(null)}
        onOpenRefund={(payment) => {
          setDetailPayment(null);
          setPaymentToRefund(payment);
        }}
      />

      <RefundModal
        isOpen={Boolean(paymentToRefund)}
        payment={paymentToRefund}
        onClose={() => setPaymentToRefund(null)}
        onRefundCompleted={handleRefundCompleted}
      />
    </div>
  );
};

export default PaymentList;
