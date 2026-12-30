import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Eye,
  RefreshCw,
  Calendar,
  XCircle,
  Receipt,
} from 'lucide-react';
import saleService, { type SaleFilterParams } from '../../services/saleService';
import type {
  SaleResponse,
  PageResponse,
  CustomerOption,
  PaymentStatus,
  SaleStatus,
} from '../../types';
import { Table, type Column } from '../../components/common/Table';
import Pagination from '../../components/common/Pagination';
import FilterBar from '../../components/common/FilterBar';
import Badge from '../../components/common/Badge';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate } from '../../utils';

export const SalesList: React.FC = () => {
  const { success, error: toastError } = useToast();

  // State
  const [salesPage, setSalesPage] = useState<PageResponse<SaleResponse> | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters state
  const [search, setSearch] = useState<string>('');
  const [selectedCustomer, setSelectedCustomer] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [selectedPaymentStatus, setSelectedPaymentStatus] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [page, setPage] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(10);
  const [sortBy, setSortBy] = useState<string>('saleDate');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Metadata dropdowns
  const [customers, setCustomers] = useState<CustomerOption[]>([]);

  // Void/Cancel modal state
  const [saleToCancel, setSaleToCancel] = useState<SaleResponse | null>(null);
  const [cancelReason, setCancelReason] = useState<string>('');
  const [isCancelling, setIsCancelling] = useState<boolean>(false);

  // Load customers for filter
  useEffect(() => {
    const loadCustomers = async () => {
      try {
        const data = await saleService.getCustomers();
        setCustomers(data);
      } catch (err) {
        console.error('Failed to load customers for filter', err);
      }
    };
    loadCustomers();
  }, []);

  // Fetch sales
  const fetchSales = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const params: SaleFilterParams = {
        page,
        size: pageSize,
        sort: `${sortBy},${sortDirection}`,
      };

      if (search.trim()) params.search = search.trim();
      if (selectedCustomer) params.customerId = Number(selectedCustomer);
      if (selectedStatus) params.status = selectedStatus as SaleStatus;
      if (selectedPaymentStatus) params.paymentStatus = selectedPaymentStatus as PaymentStatus;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const data = await saleService.getSales(params);
      setSalesPage(data);
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        'Failed to load sales invoices. Please check server connection.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }, [
    page,
    pageSize,
    sortBy,
    sortDirection,
    search,
    selectedCustomer,
    selectedStatus,
    selectedPaymentStatus,
    startDate,
    endDate,
  ]);

  useEffect(() => {
    fetchSales();
  }, [fetchSales]);

  // Handle column sorting
  const handleSort = (columnKey: string) => {
    if (sortBy === columnKey) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(columnKey);
      setSortDirection('desc');
    }
    setPage(0);
  };

  // Reset filters
  const handleResetFilters = () => {
    setSearch('');
    setSelectedCustomer('');
    setSelectedStatus('');
    setSelectedPaymentStatus('');
    setStartDate('');
    setEndDate('');
    setPage(0);
  };

  const hasActiveFilters = Boolean(
    search ||
      selectedCustomer ||
      selectedStatus ||
      selectedPaymentStatus ||
      startDate ||
      endDate
  );

  // Handle Void / Cancel
  const handleConfirmCancel = async () => {
    if (!saleToCancel) return;
    setIsCancelling(true);
    try {
      const res = await saleService.cancelSale(
        saleToCancel.id,
        cancelReason.trim() || 'Voided by authorized user'
      );
      success(`Sale invoice #${res.invoiceNumber} voided and stock restored.`);
      setSaleToCancel(null);
      setCancelReason('');
      fetchSales();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to void sale invoice';
      toastError(msg);
    } finally {
      setIsCancelling(false);
    }
  };

  // Status badges helpers
  const getPaymentStatusBadge = (status: PaymentStatus) => {
    switch (status) {
      case 'PAID':
        return <Badge variant="success" size="sm">Paid</Badge>;
      case 'PARTIAL':
        return <Badge variant="warning" size="sm">Partial</Badge>;
      case 'CREDIT':
      case 'PENDING':
        return <Badge variant="danger" size="sm">{status}</Badge>;
      case 'REFUNDED':
        return <Badge variant="neutral" size="sm">Refunded</Badge>;
      default:
        return <Badge size="sm">{status}</Badge>;
    }
  };

  const getSaleStatusBadge = (status: SaleStatus) => {
    switch (status) {
      case 'COMPLETED':
        return <Badge variant="success" size="sm">Completed</Badge>;
      case 'CONFIRMED':
        return <Badge variant="info" size="sm">Confirmed</Badge>;
      case 'VOID':
        return <Badge variant="danger" size="sm">Voided</Badge>;
      case 'DRAFT':
      default:
        return <Badge variant="neutral" size="sm">{status}</Badge>;
    }
  };

  // Table columns definition
  const columns: Column<SaleResponse>[] = [
    {
      key: 'invoiceNumber',
      header: 'Invoice #',
      sortable: true,
      render: (sale) => (
        <div>
          <Link
            to={`/sales/${sale.id}`}
            className="font-bold text-slate-900 hover:text-indigo-600 font-mono transition"
          >
            {sale.invoiceNumber}
          </Link>
          <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {formatDate(sale.saleDate)}
          </div>
        </div>
      ),
    },
    {
      key: 'customerName',
      header: 'Customer',
      sortable: false,
      render: (sale) => (
        <div>
          <div className="font-semibold text-slate-800 text-xs">
            {sale.customerName || 'Walk-in Customer'}
          </div>
          {sale.customerPhone && (
            <div className="text-xs text-slate-400 font-mono">{sale.customerPhone}</div>
          )}
        </div>
      ),
    },
    {
      key: 'grandTotal',
      header: 'Total Amount',
      sortable: true,
      render: (sale) => (
        <div className="text-xs">
          <div className="font-bold text-slate-900">{formatCurrency(sale.grandTotal)}</div>
          <div className="text-slate-400">
            Tax: {formatCurrency(sale.taxAmount)}
          </div>
        </div>
      ),
    },
    {
      key: 'paidAmount',
      header: 'Paid / Due',
      sortable: true,
      render: (sale) => (
        <div className="text-xs">
          <div className="font-medium text-emerald-600">
            Paid: {formatCurrency(sale.paidAmount)}
          </div>
          {sale.dueAmount > 0 ? (
            <div className="font-semibold text-rose-600">
              Due: {formatCurrency(sale.dueAmount)}
            </div>
          ) : (
            <div className="text-slate-400">Settled</div>
          )}
        </div>
      ),
    },
    {
      key: 'paymentStatus',
      header: 'Payment',
      sortable: true,
      render: (sale) => getPaymentStatusBadge(sale.paymentStatus),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (sale) => getSaleStatusBadge(sale.status),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (sale) => (
        <div className="flex items-center justify-end gap-1.5">
          <Link
            to={`/sales/${sale.id}`}
            title="View Details"
            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
          >
            <Eye className="w-4 h-4" />
          </Link>
          {sale.status !== 'VOID' && (
            <button
              type="button"
              onClick={() => setSaleToCancel(sale)}
              title="Void Sale"
              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
            >
              <XCircle className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Sales & Billing</h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage customer sales invoices, POS billing receipts, and receivable balances.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => fetchSales()}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition shadow-xs"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            to="/sales/create"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm hover:shadow transition"
          >
            <Plus className="w-4 h-4" />
            New Sale (POS)
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <FilterBar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(0);
        }}
        searchPlaceholder="Search by invoice number or customer..."
        hasActiveFilters={hasActiveFilters}
        onReset={handleResetFilters}
      >
        {/* Customer Filter */}
        <select
          value={selectedCustomer}
          onChange={(e) => {
            setSelectedCustomer(e.target.value);
            setPage(0);
          }}
          className="bg-slate-50 border border-slate-200 rounded-lg text-xs py-2 px-3 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium cursor-pointer"
        >
          <option value="">All Customers</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} {c.phone ? `(${c.phone})` : ''}
            </option>
          ))}
        </select>

        {/* Payment Status Filter */}
        <select
          value={selectedPaymentStatus}
          onChange={(e) => {
            setSelectedPaymentStatus(e.target.value);
            setPage(0);
          }}
          className="bg-slate-50 border border-slate-200 rounded-lg text-xs py-2 px-3 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium cursor-pointer"
        >
          <option value="">All Payment Statuses</option>
          <option value="PAID">Paid</option>
          <option value="PARTIAL">Partial</option>
          <option value="CREDIT">Credit</option>
          <option value="PENDING">Pending</option>
        </select>

        {/* Sale Status Filter */}
        <select
          value={selectedStatus}
          onChange={(e) => {
            setSelectedStatus(e.target.value);
            setPage(0);
          }}
          className="bg-slate-50 border border-slate-200 rounded-lg text-xs py-2 px-3 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium cursor-pointer"
        >
          <option value="">All Sale Statuses</option>
          <option value="COMPLETED">Completed</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="VOID">Voided</option>
        </select>

        {/* Start Date */}
        <input
          type="date"
          value={startDate}
          onChange={(e) => {
            setStartDate(e.target.value);
            setPage(0);
          }}
          className="bg-slate-50 border border-slate-200 rounded-lg text-xs py-2 px-3 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
        />

        {/* End Date */}
        <input
          type="date"
          value={endDate}
          onChange={(e) => {
            setEndDate(e.target.value);
            setPage(0);
          }}
          className="bg-slate-50 border border-slate-200 rounded-lg text-xs py-2 px-3 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
        />
      </FilterBar>

      {/* Main Content */}
      {errorMessage ? (
        <ErrorState message={errorMessage} onRetry={fetchSales} />
      ) : !isLoading && salesPage?.content.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8">
          <EmptyState
            title={hasActiveFilters ? 'No matching sales found' : 'No sales invoices recorded'}
            description={
              hasActiveFilters
                ? 'Try modifying your search query or date range filters to view sales.'
                : 'Get started by creating your first sales bill in the POS terminal.'
            }
            icon={<Receipt className="w-10 h-10 stroke-[1.5]" />}
            actionLabel={hasActiveFilters ? 'Clear Filters' : 'Create First Sale'}
            onAction={hasActiveFilters ? handleResetFilters : undefined}
          />
        </div>
      ) : (
        <div className="space-y-0">
          <Table<SaleResponse>
            columns={columns}
            data={salesPage?.content || []}
            keyExtractor={(item) => item.id}
            sortBy={sortBy}
            sortDirection={sortDirection}
            onSort={handleSort}
            isLoading={isLoading}
          />

          {salesPage && (
            <Pagination
              currentPage={salesPage.number}
              totalPages={salesPage.totalPages}
              totalElements={salesPage.totalElements}
              pageSize={pageSize}
              onPageChange={(p) => setPage(p)}
              onPageSizeChange={(sz) => {
                setPageSize(sz);
                setPage(0);
              }}
            />
          )}
        </div>
      )}

      {/* Void/Cancel Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(saleToCancel)}
        title="Void Sale Invoice"
        message={
          saleToCancel
            ? `Are you sure you want to void invoice #${saleToCancel.invoiceNumber}? This will automatically restore deducted items back to inventory and adjust customer balance.`
            : ''
        }
        confirmLabel="Confirm Void"
        isDestructive={true}
        isLoading={isCancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => {
          setSaleToCancel(null);
          setCancelReason('');
        }}
      />
    </div>
  );
};

export default SalesList;
