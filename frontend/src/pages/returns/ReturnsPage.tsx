import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Plus,
  RefreshCw,
  ShoppingCart,
  Receipt,
  User,
  Truck,
  Eye,
  ArrowDownLeft,
  ArrowUpRight,
  Archive,
} from 'lucide-react';
import returnService from '../../services/returnService';
import type {
  SalesReturnResponse,
  PurchaseReturnResponse,
  PageResponse,
  ReturnFilterParams,
  ReturnStatus,
} from '../../types';
import { Table, type Column } from '../../components/common/Table';
import Pagination from '../../components/common/Pagination';
import FilterBar from '../../components/common/FilterBar';
import Badge from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { formatCurrency, formatDate } from '../../utils';
import CreateSalesReturnModal from './CreateSalesReturnModal';
import CreatePurchaseReturnModal from './CreatePurchaseReturnModal';
import ReturnDetailModal from './ReturnDetailModal';

type ReturnTab = 'sales' | 'purchases';

export const ReturnsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ReturnTab>('sales');

  // Sales returns data
  const [salesPage, setSalesPage] = useState<PageResponse<SalesReturnResponse>>({
    content: [],
    totalPages: 0,
    totalElements: 0,
    size: 10,
    number: 0,
    first: true,
    last: true,
    empty: true,
  });

  // Purchase returns data
  const [purchasesPage, setPurchasesPage] = useState<PageResponse<PurchaseReturnResponse>>({
    content: [],
    totalPages: 0,
    totalElements: 0,
    size: 10,
    number: 0,
    first: true,
    last: true,
    empty: true,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters & Pagination
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [sortBy, setSortBy] = useState('returnDate');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Modals
  const [isSalesModalOpen, setIsSalesModalOpen] = useState(false);
  const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);

  const [detailModalState, setDetailModalState] = useState<{
    isOpen: boolean;
    type: 'sales' | 'purchases';
    salesReturn: SalesReturnResponse | null;
    purchaseReturn: PurchaseReturnResponse | null;
  }>({
    isOpen: false,
    type: 'sales',
    salesReturn: null,
    purchaseReturn: null,
  });

  // Fetch Sales Returns
  const fetchSalesReturns = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const params: ReturnFilterParams = {
        page,
        size: pageSize,
        sort: `${sortBy},${sortDirection}`,
      };
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter as ReturnStatus;

      const data = await returnService.getSalesReturns(params);
      setSalesPage(data);
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        'Failed to load sales returns. Please verify network connection.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, sortBy, sortDirection, search, statusFilter]);

  // Fetch Purchase Returns
  const fetchPurchaseReturns = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const params: ReturnFilterParams = {
        page,
        size: pageSize,
        sort: `${sortBy},${sortDirection}`,
      };
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter as ReturnStatus;

      const data = await returnService.getPurchaseReturns(params);
      setPurchasesPage(data);
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        'Failed to load purchase returns. Please verify network connection.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, sortBy, sortDirection, search, statusFilter]);

  // Refetch when tab changes or dependencies change
  useEffect(() => {
    if (activeTab === 'sales') {
      fetchSalesReturns();
    } else {
      fetchPurchaseReturns();
    }
  }, [activeTab, fetchSalesReturns, fetchPurchaseReturns]);

  // Metrics summary
  const totalSalesRefund = useMemo(() => {
    return salesPage.content.reduce((sum, r) => sum + (Number(r.totalAmount) || 0), 0);
  }, [salesPage]);

  const totalPurchaseCredit = useMemo(() => {
    return purchasesPage.content.reduce((sum, r) => sum + (Number(r.totalAmount) || 0), 0);
  }, [purchasesPage]);

  // Column sorting
  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setSortDirection('desc');
    }
    setPage(0);
  };

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('');
    setPage(0);
  };

  const hasActiveFilters = Boolean(search || statusFilter);

  const statusVariantMap: Record<string, 'success' | 'warning' | 'info' | 'danger' | 'neutral'> = {
    COMPLETED: 'success',
    APPROVED: 'info',
    PENDING: 'warning',
    REJECTED: 'danger',
  };

  // Sales Returns Table Columns
  const salesColumns: Column<SalesReturnResponse>[] = [
    {
      key: 'returnNumber',
      header: 'Return Number',
      sortable: true,
      render: (r) => (
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-600">
            <ArrowDownLeft className="w-4 h-4" />
          </div>
          <div>
            <button
              type="button"
              onClick={() =>
                setDetailModalState({
                  isOpen: true,
                  type: 'sales',
                  salesReturn: r,
                  purchaseReturn: null,
                })
              }
              className="font-mono text-xs font-bold text-slate-900 hover:text-indigo-600 transition block text-left"
            >
              {r.returnNumber}
            </button>
            <span className="text-[11px] text-slate-400">
              {r.items?.length || 0} line items
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'saleInvoiceNumber',
      header: 'Sale Invoice',
      sortable: false,
      render: (r) => (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-medium bg-slate-100 text-slate-700">
          <Receipt className="w-3 h-3 text-slate-400" />
          {r.saleInvoiceNumber}
        </span>
      ),
    },
    {
      key: 'customerName',
      header: 'Customer',
      sortable: false,
      render: (r) => (
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-800">
          <User className="w-3.5 h-3.5 text-slate-400" />
          <span>{r.customerName || 'Walk-in Customer'}</span>
        </div>
      ),
    },
    {
      key: 'returnDate',
      header: 'Return Date',
      sortable: true,
      render: (r) => (
        <span className="text-xs text-slate-500">{formatDate(r.returnDate)}</span>
      ),
    },
    {
      key: 'totalAmount',
      header: 'Refund Amount',
      sortable: true,
      render: (r) => (
        <span className="font-bold text-xs text-slate-900">
          {formatCurrency(r.totalAmount)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: false,
      render: (r) => (
        <Badge variant={statusVariantMap[r.status] || 'neutral'} size="sm">
          {r.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={() =>
              setDetailModalState({
                isOpen: true,
                type: 'sales',
                salesReturn: r,
                purchaseReturn: null,
              })
            }
            title="Inspect Details"
            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  // Purchase Returns Table Columns
  const purchaseColumns: Column<PurchaseReturnResponse>[] = [
    {
      key: 'returnNumber',
      header: 'Return Number',
      sortable: true,
      render: (r) => (
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-amber-50 border border-amber-100 text-amber-600">
            <ArrowUpRight className="w-4 h-4" />
          </div>
          <div>
            <button
              type="button"
              onClick={() =>
                setDetailModalState({
                  isOpen: true,
                  type: 'purchases',
                  salesReturn: null,
                  purchaseReturn: r,
                })
              }
              className="font-mono text-xs font-bold text-slate-900 hover:text-indigo-600 transition block text-left"
            >
              {r.returnNumber}
            </button>
            <span className="text-[11px] text-slate-400">
              {r.items?.length || 0} line items
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'purchaseInvoiceNumber',
      header: 'Purchase Invoice',
      sortable: false,
      render: (r) => (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-medium bg-slate-100 text-slate-700">
          <ShoppingCart className="w-3 h-3 text-slate-400" />
          {r.purchaseInvoiceNumber}
        </span>
      ),
    },
    {
      key: 'supplierName',
      header: 'Supplier',
      sortable: false,
      render: (r) => (
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-800">
          <Truck className="w-3.5 h-3.5 text-slate-400" />
          <span>{r.supplierName || 'General Supplier'}</span>
        </div>
      ),
    },
    {
      key: 'returnDate',
      header: 'Return Date',
      sortable: true,
      render: (r) => (
        <span className="text-xs text-slate-500">{formatDate(r.returnDate)}</span>
      ),
    },
    {
      key: 'totalAmount',
      header: 'Credit / Recovered',
      sortable: true,
      render: (r) => (
        <span className="font-bold text-xs text-slate-900">
          {formatCurrency(r.totalAmount)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: false,
      render: (r) => (
        <Badge variant={statusVariantMap[r.status] || 'neutral'} size="sm">
          {r.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={() =>
              setDetailModalState({
                isOpen: true,
                type: 'purchases',
                salesReturn: null,
                purchaseReturn: r,
              })
            }
            title="Inspect Details"
            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Returns Management</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
              RMA & Inventory
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Track customer sales returns, vendor purchase returns, and stock restock adjustments.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (activeTab === 'sales') fetchSalesReturns();
              else fetchPurchaseReturns();
            }}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition shadow-xs disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          {activeTab === 'sales' ? (
            <button
              type="button"
              onClick={() => setIsSalesModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm hover:shadow transition"
            >
              <Plus className="w-4 h-4" />
              New Customer Return
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsPurchaseModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm hover:shadow transition"
            >
              <Plus className="w-4 h-4" />
              New Supplier Return
            </button>
          )}
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Sales Returns
            </span>
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{salesPage.totalElements}</div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Customer refund transactions</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Purchase Returns
            </span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-amber-700 mt-2">{purchasesPage.totalElements}</div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Vendor return credit orders</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Refunds Disbursed
            </span>
            <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-rose-700 mt-2">{formatCurrency(totalSalesRefund)}</div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Current page refund total</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Supplier Credits
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <Archive className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-2">{formatCurrency(totalPurchaseCredit)}</div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Current page credit total</span>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex border-b border-slate-200 space-x-6">
        <button
          type="button"
          onClick={() => {
            setActiveTab('sales');
            setPage(0);
          }}
          className={`flex items-center gap-2 pb-3.5 text-sm font-semibold transition border-b-2 -mb-px cursor-pointer ${
            activeTab === 'sales'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ArrowDownLeft className="w-4 h-4" />
          <span>Customer Sales Returns ({salesPage.totalElements})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('purchases');
            setPage(0);
          }}
          className={`flex items-center gap-2 pb-3.5 text-sm font-semibold transition border-b-2 -mb-px cursor-pointer ${
            activeTab === 'purchases'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ArrowUpRight className="w-4 h-4" />
          <span>Supplier Purchase Returns ({purchasesPage.totalElements})</span>
        </button>
      </div>

      {/* Main Content Area */}
      <div className="space-y-4">
        {/* Filter Bar */}
        <FilterBar
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(0);
          }}
          searchPlaceholder={
            activeTab === 'sales'
              ? 'Search by return number, customer, or sale invoice...'
              : 'Search by return number, supplier, or purchase invoice...'
          }
          hasActiveFilters={hasActiveFilters}
          onReset={handleResetFilters}
        >
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(0);
            }}
            className="bg-slate-50 border border-slate-200 rounded-lg text-xs py-2 px-3 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium cursor-pointer"
          >
            <option value="">All Statuses</option>
            <option value="COMPLETED">Completed</option>
            <option value="APPROVED">Approved</option>
            <option value="PENDING">Pending</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </FilterBar>

        {/* Data Table or States */}
        {errorMessage ? (
          <ErrorState
            message={errorMessage}
            onRetry={activeTab === 'sales' ? fetchSalesReturns : fetchPurchaseReturns}
          />
        ) : activeTab === 'sales' ? (
          !isLoading && salesPage.content.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-8">
              <EmptyState
                title={hasActiveFilters ? 'No matching customer returns' : 'No sales returns recorded'}
                description={
                  hasActiveFilters
                    ? 'Try modifying your search or reset filters to display all customer returns.'
                    : 'Process returns for sales orders, restock inventory items, or record scrap dispositions.'
                }
                actionLabel={hasActiveFilters ? 'Reset Filters' : 'New Customer Return'}
                onAction={hasActiveFilters ? handleResetFilters : () => setIsSalesModalOpen(true)}
              />
            </div>
          ) : (
            <div className="space-y-0">
              <Table<SalesReturnResponse>
                columns={salesColumns}
                data={salesPage.content}
                keyExtractor={(item) => item.id}
                sortBy={sortBy}
                sortDirection={sortDirection}
                onSort={handleSort}
                isLoading={isLoading}
              />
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
            </div>
          )
        ) : !isLoading && purchasesPage.content.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-8">
            <EmptyState
              title={hasActiveFilters ? 'No matching supplier returns' : 'No purchase returns recorded'}
              description={
                hasActiveFilters
                  ? 'Try modifying your search or reset filters to display all supplier returns.'
                  : 'Record outward returns to suppliers to debit on-hand inventory and claim vendor credit.'
              }
              actionLabel={hasActiveFilters ? 'Reset Filters' : 'New Supplier Return'}
              onAction={hasActiveFilters ? handleResetFilters : () => setIsPurchaseModalOpen(true)}
            />
          </div>
        ) : (
          <div className="space-y-0">
            <Table<PurchaseReturnResponse>
              columns={purchaseColumns}
              data={purchasesPage.content}
              keyExtractor={(item) => item.id}
              sortBy={sortBy}
              sortDirection={sortDirection}
              onSort={handleSort}
              isLoading={isLoading}
            />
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
          </div>
        )}
      </div>

      {/* Create Sales Return Modal */}
      <CreateSalesReturnModal
        isOpen={isSalesModalOpen}
        onClose={() => setIsSalesModalOpen(false)}
        onSaved={() => {
          fetchSalesReturns();
        }}
      />

      {/* Create Purchase Return Modal */}
      <CreatePurchaseReturnModal
        isOpen={isPurchaseModalOpen}
        onClose={() => setIsPurchaseModalOpen(false)}
        onSaved={() => {
          fetchPurchaseReturns();
        }}
      />

      {/* Inspection Detail Modal */}
      <ReturnDetailModal
        isOpen={detailModalState.isOpen}
        type={detailModalState.type}
        salesReturn={detailModalState.salesReturn}
        purchaseReturn={detailModalState.purchaseReturn}
        onClose={() =>
          setDetailModalState((prev) => ({ ...prev, isOpen: false }))
        }
      />
    </div>
  );
};

export default ReturnsPage;
