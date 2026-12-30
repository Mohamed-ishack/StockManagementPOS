import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Eye,
  RefreshCw,
  Calendar,
  XCircle,
  FileSpreadsheet,
} from 'lucide-react';
import purchaseService, { type PurchaseFilterParams } from '../../services/purchaseService';
import type {
  PurchaseResponse,
  PageResponse,
  SupplierOption,
  PaymentStatus,
  PurchaseStatus,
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

export const PurchaseList: React.FC = () => {
  const { success, error: toastError } = useToast();

  // State
  const [purchasesPage, setPurchasesPage] = useState<PageResponse<PurchaseResponse> | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters state
  const [search, setSearch] = useState<string>('');
  const [selectedSupplier, setSelectedSupplier] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [selectedPaymentStatus, setSelectedPaymentStatus] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [page, setPage] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(10);
  const [sortBy, setSortBy] = useState<string>('purchaseDate');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Metadata dropdowns
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);

  // Cancellation modal state
  const [purchaseToCancel, setPurchaseToCancel] = useState<PurchaseResponse | null>(null);
  const [cancelReason, setCancelReason] = useState<string>('');
  const [isCancelling, setIsCancelling] = useState<boolean>(false);

  // Load suppliers for filter
  useEffect(() => {
    const loadSuppliers = async () => {
      try {
        const data = await purchaseService.getSuppliers();
        setSuppliers(data);
      } catch (err) {
        console.error('Failed to load suppliers for filter', err);
      }
    };
    loadSuppliers();
  }, []);

  // Fetch purchases
  const fetchPurchases = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const params: PurchaseFilterParams = {
        page,
        size: pageSize,
        sort: `${sortBy},${sortDirection}`,
      };

      if (search.trim()) params.search = search.trim();
      if (selectedSupplier) params.supplierId = Number(selectedSupplier);
      if (selectedStatus) params.status = selectedStatus as PurchaseStatus;
      if (selectedPaymentStatus) params.paymentStatus = selectedPaymentStatus as PaymentStatus;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const data = await purchaseService.getPurchases(params);
      setPurchasesPage(data);
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        'Failed to load purchase invoices. Please check connection.';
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
    selectedSupplier,
    selectedStatus,
    selectedPaymentStatus,
    startDate,
    endDate,
  ]);

  useEffect(() => {
    fetchPurchases();
  }, [fetchPurchases]);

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
    setSelectedSupplier('');
    setSelectedStatus('');
    setSelectedPaymentStatus('');
    setStartDate('');
    setEndDate('');
    setPage(0);
  };

  const hasActiveFilters = Boolean(
    search ||
      selectedSupplier ||
      selectedStatus ||
      selectedPaymentStatus ||
      startDate ||
      endDate
  );

  // Handle Cancellation
  const handleConfirmCancel = async () => {
    if (!purchaseToCancel) return;
    setIsCancelling(true);
    try {
      const res = await purchaseService.cancelPurchase(
        purchaseToCancel.id,
        cancelReason.trim() || 'Cancelled via administrator dashboard'
      );
      success(`Purchase invoice ${res.invoiceNumber} cancelled and inventory reversed.`);
      setPurchaseToCancel(null);
      setCancelReason('');
      fetchPurchases();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to cancel purchase invoice';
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

  const getPurchaseStatusBadge = (status: PurchaseStatus) => {
    switch (status) {
      case 'RECEIVED':
        return <Badge variant="success" size="sm">Received</Badge>;
      case 'ORDERED':
        return <Badge variant="info" size="sm">Ordered</Badge>;
      case 'CANCELLED':
        return <Badge variant="danger" size="sm">Cancelled</Badge>;
      case 'DRAFT':
      default:
        return <Badge variant="neutral" size="sm">{status}</Badge>;
    }
  };

  // Table columns definition
  const columns: Column<PurchaseResponse>[] = [
    {
      key: 'invoiceNumber',
      header: 'Invoice #',
      sortable: true,
      render: (purchase) => (
        <div>
          <Link
            to={`/purchases/${purchase.id}`}
            className="font-bold text-slate-900 hover:text-indigo-600 font-mono transition"
          >
            {purchase.invoiceNumber}
          </Link>
          <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {formatDate(purchase.purchaseDate)}
          </div>
        </div>
      ),
    },
    {
      key: 'supplierName',
      header: 'Supplier',
      sortable: false,
      render: (purchase) => (
        <div>
          <div className="font-semibold text-slate-800 text-xs">
            {purchase.supplierName || 'Unknown Supplier'}
          </div>
          {purchase.supplierPhone && (
            <div className="text-xs text-slate-400 font-mono">{purchase.supplierPhone}</div>
          )}
        </div>
      ),
    },
    {
      key: 'grandTotal',
      header: 'Total Amount',
      sortable: true,
      render: (purchase) => (
        <div className="text-xs">
          <div className="font-bold text-slate-900">{formatCurrency(purchase.grandTotal)}</div>
          <div className="text-slate-400">
            Tax: {formatCurrency(purchase.taxAmount)}
          </div>
        </div>
      ),
    },
    {
      key: 'paidAmount',
      header: 'Paid / Due',
      sortable: true,
      render: (purchase) => (
        <div className="text-xs">
          <div className="font-medium text-emerald-600">
            Paid: {formatCurrency(purchase.paidAmount)}
          </div>
          {purchase.dueAmount > 0 ? (
            <div className="font-semibold text-rose-600">
              Due: {formatCurrency(purchase.dueAmount)}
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
      render: (purchase) => getPaymentStatusBadge(purchase.paymentStatus),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (purchase) => getPurchaseStatusBadge(purchase.status),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (purchase) => (
        <div className="flex items-center justify-end gap-1.5">
          <Link
            to={`/purchases/${purchase.id}`}
            title="View Details"
            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
          >
            <Eye className="w-4 h-4" />
          </Link>
          {purchase.status !== 'CANCELLED' && (
            <button
              type="button"
              onClick={() => setPurchaseToCancel(purchase)}
              title="Cancel Purchase"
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
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Purchase Invoices</h1>
          <p className="text-sm text-slate-500 mt-1">
            Track inbound vendor shipments, purchase invoices, and inventory receipts.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => fetchPurchases()}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition shadow-xs"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            to="/purchases/create"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm hover:shadow transition"
          >
            <Plus className="w-4 h-4" />
            New Purchase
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
        searchPlaceholder="Search by invoice number or notes..."
        hasActiveFilters={hasActiveFilters}
        onReset={handleResetFilters}
      >
        {/* Supplier Filter */}
        <select
          value={selectedSupplier}
          onChange={(e) => {
            setSelectedSupplier(e.target.value);
            setPage(0);
          }}
          className="bg-slate-50 border border-slate-200 rounded-lg text-xs py-2 px-3 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium cursor-pointer"
        >
          <option value="">All Suppliers</option>
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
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

        {/* Purchase Status Filter */}
        <select
          value={selectedStatus}
          onChange={(e) => {
            setSelectedStatus(e.target.value);
            setPage(0);
          }}
          className="bg-slate-50 border border-slate-200 rounded-lg text-xs py-2 px-3 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium cursor-pointer"
        >
          <option value="">All Invoice Statuses</option>
          <option value="RECEIVED">Received</option>
          <option value="ORDERED">Ordered</option>
          <option value="CANCELLED">Cancelled</option>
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
        <ErrorState message={errorMessage} onRetry={fetchPurchases} />
      ) : !isLoading && purchasesPage?.content.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8">
          <EmptyState
            title={hasActiveFilters ? 'No matching purchase invoices' : 'No purchase records recorded'}
            description={
              hasActiveFilters
                ? 'Try modifying your search or date criteria to find purchase invoices.'
                : 'Create your first supplier purchase invoice to replenish warehouse stock.'
            }
            icon={<FileSpreadsheet className="w-10 h-10 stroke-[1.5]" />}
            actionLabel={hasActiveFilters ? 'Clear Filters' : 'Create Purchase'}
            onAction={hasActiveFilters ? handleResetFilters : undefined}
          />
        </div>
      ) : (
        <div className="space-y-0">
          <Table<PurchaseResponse>
            columns={columns}
            data={purchasesPage?.content || []}
            keyExtractor={(item) => item.id}
            sortBy={sortBy}
            sortDirection={sortDirection}
            onSort={handleSort}
            isLoading={isLoading}
          />

          {purchasesPage && (
            <Pagination
              currentPage={purchasesPage.number}
              totalPages={purchasesPage.totalPages}
              totalElements={purchasesPage.totalElements}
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

      {/* Cancellation Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(purchaseToCancel)}
        title="Cancel Purchase Invoice"
        message={
          purchaseToCancel
            ? `Are you sure you want to cancel invoice #${purchaseToCancel.invoiceNumber}? This will automatically deduct received stock levels, reverse supplier ledger balances, and mark this invoice as CANCELLED.`
            : ''
        }
        confirmLabel="Confirm Cancellation"
        isDestructive={true}
        isLoading={isCancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => {
          setPurchaseToCancel(null);
          setCancelReason('');
        }}
      />
    </div>
  );
};

export default PurchaseList;
