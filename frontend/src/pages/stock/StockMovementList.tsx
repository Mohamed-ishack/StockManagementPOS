import React, { useEffect, useState, useCallback } from 'react';
import {
  RefreshCw,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  User,
  Activity,
  XCircle,
} from 'lucide-react';
import stockService, { type StockMovementFilterParams } from '../../services/stockService';
import type {
  StockMovement,
  PageResponse,
  StockMovementType,
} from '../../types';
import { Table, type Column } from '../../components/common/Table';
import Pagination from '../../components/common/Pagination';
import FilterBar from '../../components/common/FilterBar';
import Badge from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { formatDate } from '../../utils';

interface StockMovementListProps {
  initialProductId?: number | null;
  initialProductName?: string | null;
  onClearProductFilter?: () => void;
}

export const StockMovementList: React.FC<StockMovementListProps> = ({
  initialProductId,
  initialProductName,
  onClearProductFilter,
}) => {
  // Data State
  const [movementsPage, setMovementsPage] = useState<PageResponse<StockMovement> | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters State
  const [search, setSearch] = useState<string>('');
  const [selectedType, setSelectedType] = useState<StockMovementType | ''>('');
  const [selectedRefType, setSelectedRefType] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [page, setPage] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(10);
  const [sortBy, setSortBy] = useState<string>('createdAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Fetch movements
  const fetchMovements = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const params: StockMovementFilterParams = {
        page,
        size: pageSize,
        sort: `${sortBy},${sortDirection}`,
      };

      if (initialProductId) params.productId = initialProductId;
      if (search.trim()) params.search = search.trim();
      if (selectedType) params.movementType = selectedType as StockMovementType;
      if (selectedRefType) params.referenceType = selectedRefType;
      if (startDate) params.startDate = `${startDate}T00:00:00`;
      if (endDate) params.endDate = `${endDate}T23:59:59`;

      const data = await stockService.getStockMovements(params);
      setMovementsPage(data);
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        'Failed to load stock movement ledger. Check connection.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }, [
    page,
    pageSize,
    sortBy,
    sortDirection,
    initialProductId,
    search,
    selectedType,
    selectedRefType,
    startDate,
    endDate,
  ]);

  useEffect(() => {
    fetchMovements();
  }, [fetchMovements]);

  // Handle column sort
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
    setSelectedType('');
    setSelectedRefType('');
    setStartDate('');
    setEndDate('');
    setPage(0);
    if (onClearProductFilter) {
      onClearProductFilter();
    }
  };

  const hasActiveFilters = Boolean(
    search || selectedType || selectedRefType || startDate || endDate || initialProductId
  );

  // Movement Type Badges helper
  const renderMovementBadge = (type: StockMovementType) => {
    const isPositive = [
      'PURCHASE',
      'SALES_RETURN',
      'ADJUSTMENT_IN',
      'TRANSFER_IN',
      'OPENING_STOCK',
    ].includes(type);

    return (
      <Badge variant={isPositive ? 'success' : 'danger'} size="sm">
        {isPositive ? (
          <ArrowUpRight className="w-3 h-3 mr-1" />
        ) : (
          <ArrowDownLeft className="w-3 h-3 mr-1" />
        )}
        {type}
      </Badge>
    );
  };

  // Columns definition
  const columns: Column<StockMovement>[] = [
    {
      key: 'createdAt',
      header: 'Date & Time',
      sortable: true,
      render: (m) => (
        <div className="text-xs">
          <div className="font-semibold text-slate-800 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            {formatDate(m.createdAt)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>
      ),
    },
    {
      key: 'productName',
      header: 'Product',
      sortable: false,
      render: (m) => (
        <div>
          <div className="font-bold text-slate-900 text-xs">{m.productName}</div>
          <div className="text-[11px] text-slate-400 font-mono mt-0.5">SKU: {m.productSku}</div>
        </div>
      ),
    },
    {
      key: 'movementType',
      header: 'Movement Type',
      sortable: false,
      render: (m) => renderMovementBadge(m.movementType),
    },
    {
      key: 'quantity',
      header: 'Quantity Delta',
      sortable: false,
      render: (m) => {
        const isPositive = m.quantity > 0;
        return (
          <span
            className={`font-black text-xs ${
              isPositive ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {isPositive ? `+${m.quantity}` : `${m.quantity}`}
          </span>
        );
      },
    },
    {
      key: 'stockFlow',
      header: 'Stock Flow (Prev -> New)',
      sortable: false,
      render: (m) => (
        <div className="text-xs font-mono">
          <span className="text-slate-500">{m.previousStock}</span>
          <span className="text-slate-300 mx-1.5">→</span>
          <span className="font-extrabold text-slate-900">{m.newStock}</span>
        </div>
      ),
    },
    {
      key: 'reference',
      header: 'Reference & Remarks',
      sortable: false,
      render: (m) => (
        <div className="text-xs max-w-xs">
          <div className="font-semibold text-slate-800">
            {m.referenceType} {m.referenceId ? `#${m.referenceId}` : ''}
          </div>
          {m.remarks && (
            <div className="text-[11px] text-slate-500 italic mt-0.5 truncate" title={m.remarks}>
              {m.remarks}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'createdBy',
      header: 'Audited User',
      sortable: false,
      render: (m) => (
        <div className="inline-flex items-center gap-1.5 text-xs text-slate-700 bg-slate-50 px-2 py-1 rounded-lg border border-slate-200">
          <User className="w-3 h-3 text-slate-400" />
          <span className="font-medium font-mono">{m.createdBy || 'system'}</span>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Stock Movement Audit Ledger</h2>
            {initialProductName && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                Filtered: {initialProductName}
                <button
                  type="button"
                  onClick={onClearProductFilter}
                  className="hover:text-indigo-900 transition"
                  title="Clear Product Filter"
                >
                  <XCircle className="w-3.5 h-3.5" />
                </button>
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500">
            Immutable transaction history of every inward, outward, and adjustment inventory change.
          </p>
        </div>
        <button
          type="button"
          onClick={() => fetchMovements()}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition shadow-xs self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh Ledger
        </button>
      </div>

      {/* Filter Bar */}
      <FilterBar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(0);
        }}
        searchPlaceholder="Search remarks or SKU..."
        hasActiveFilters={hasActiveFilters}
        onReset={handleResetFilters}
      >
        {/* Movement Type Filter */}
        <select
          value={selectedType}
          onChange={(e) => {
            setSelectedType(e.target.value as StockMovementType);
            setPage(0);
          }}
          className="bg-slate-50 border border-slate-200 rounded-lg text-xs py-2 px-3 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium cursor-pointer"
        >
          <option value="">All Movement Types</option>
          <option value="PURCHASE">PURCHASE (+)</option>
          <option value="SALE">SALE (-)</option>
          <option value="ADJUSTMENT_IN">ADJUSTMENT_IN (+)</option>
          <option value="ADJUSTMENT_OUT">ADJUSTMENT_OUT (-)</option>
          <option value="DAMAGE">DAMAGE (-)</option>
          <option value="SALES_RETURN">SALES_RETURN (+)</option>
          <option value="PURCHASE_RETURN">PURCHASE_RETURN (-)</option>
          <option value="TRANSFER_IN">TRANSFER_IN (+)</option>
          <option value="TRANSFER_OUT">TRANSFER_OUT (-)</option>
          <option value="OPENING_STOCK">OPENING_STOCK (+)</option>
        </select>

        {/* Reference Type Filter */}
        <select
          value={selectedRefType}
          onChange={(e) => {
            setSelectedRefType(e.target.value);
            setPage(0);
          }}
          className="bg-slate-50 border border-slate-200 rounded-lg text-xs py-2 px-3 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium cursor-pointer"
        >
          <option value="">All Reference Types</option>
          <option value="STOCK_ADJUSTMENT">STOCK_ADJUSTMENT</option>
          <option value="SALE">SALE</option>
          <option value="PURCHASE">PURCHASE</option>
          <option value="SALES_RETURN">SALES_RETURN</option>
          <option value="PURCHASE_RETURN">PURCHASE_RETURN</option>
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

      {/* Main Movement Table */}
      {errorMessage ? (
        <ErrorState message={errorMessage} onRetry={fetchMovements} />
      ) : !isLoading && movementsPage?.content.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8">
          <EmptyState
            title={hasActiveFilters ? 'No matching stock movements' : 'No movements recorded yet'}
            description={
              hasActiveFilters
                ? 'Try adjusting your movement type, reference type, or date criteria.'
                : 'Stock movements are recorded automatically on purchase receipts, sales billing, and manual adjustments.'
            }
            icon={<Activity className="w-10 h-10 stroke-[1.5]" />}
            actionLabel={hasActiveFilters ? 'Clear Filters' : undefined}
            onAction={hasActiveFilters ? handleResetFilters : undefined}
          />
        </div>
      ) : (
        <div className="space-y-0">
          <Table<StockMovement>
            columns={columns}
            data={movementsPage?.content || []}
            keyExtractor={(item) => item.id}
            sortBy={sortBy}
            sortDirection={sortDirection}
            onSort={handleSort}
            isLoading={isLoading}
          />

          {movementsPage && (
            <Pagination
              currentPage={movementsPage.number}
              totalPages={movementsPage.totalPages}
              totalElements={movementsPage.totalElements}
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
    </div>
  );
};

export default StockMovementList;
