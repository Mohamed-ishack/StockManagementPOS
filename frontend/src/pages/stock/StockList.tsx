import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Boxes,
  RefreshCw,
  SlidersHorizontal,
  History,
  AlertTriangle,
  XCircle,
  CheckCircle,
} from 'lucide-react';
import stockService, { type StockFilterParams } from '../../services/stockService';
import productService from '../../services/productService';
import type {
  ProductStock,
  PageResponse,
  CategoryOption,
  BrandOption,
  StockStatus,
} from '../../types';
import { Table, type Column } from '../../components/common/Table';
import Pagination from '../../components/common/Pagination';
import FilterBar from '../../components/common/FilterBar';
import Badge from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import StockAdjustment from './StockAdjustment';
import { formatCurrency } from '../../utils';

interface StockListProps {
  onSelectProductHistory?: (productId: number, productName: string) => void;
}

export const StockList: React.FC<StockListProps> = ({ onSelectProductHistory }) => {
  // Data State
  const [stockPage, setStockPage] = useState<PageResponse<ProductStock> | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<StockStatus | ''>('');
  const [page, setPage] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(10);
  const [sortBy, setSortBy] = useState<string>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Metadata Dropdowns
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [brands, setBrands] = useState<BrandOption[]>([]);

  // Adjustment Modal State
  const [adjustmentProduct, setAdjustmentProduct] = useState<ProductStock | null>(null);
  const [isAdjustmentModalOpen, setIsAdjustmentModalOpen] = useState<boolean>(false);

  // Load Categories & Brands
  useEffect(() => {
    const loadMetadata = async () => {
      try {
        const [cats, brs] = await Promise.all([
          productService.getCategories(),
          productService.getBrands(),
        ]);
        setCategories(cats);
        setBrands(brs);
      } catch (err) {
        console.error('Failed to load stock filter metadata', err);
      }
    };
    loadMetadata();
  }, []);

  // Fetch Stock Data
  const fetchStock = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const params: StockFilterParams = {
        page,
        size: pageSize,
        sort: `${sortBy},${sortDirection}`,
      };

      if (search.trim()) params.search = search.trim();
      if (selectedCategory) params.categoryId = Number(selectedCategory);

      // Handle dedicated endpoints or standard stock endpoint
      let data: PageResponse<ProductStock>;
      if (selectedStatus === 'LOW_STOCK') {
        data = await stockService.getLowStockProducts(page, pageSize);
      } else if (selectedStatus === 'OUT_OF_STOCK') {
        data = await stockService.getOutOfStockProducts(page, pageSize);
      } else {
        data = await stockService.getCurrentStock(params);
      }

      setStockPage(data);
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        'Failed to load stock inventory data. Check connection.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, sortBy, sortDirection, search, selectedCategory, selectedStatus]);

  useEffect(() => {
    fetchStock();
  }, [fetchStock]);

  // Client-side brand filter (if brand is selected and not handled on currentStock endpoint)
  const filteredContent = useMemo(() => {
    if (!stockPage?.content) return [];
    let items = stockPage.content;
    if (selectedBrand) {
      const brandObj = brands.find((b) => b.id === Number(selectedBrand));
      if (brandObj) {
        items = items.filter((i) => i.brandName === brandObj.name);
      }
    }
    if (selectedStatus === 'IN_STOCK') {
      items = items.filter((i) => !i.isLowStock && !i.isOutOfStock);
    }
    return items;
  }, [stockPage, selectedBrand, selectedStatus, brands]);

  // Sorting Handler
  const handleSort = (columnKey: string) => {
    if (sortBy === columnKey) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(columnKey);
      setSortDirection('asc');
    }
    setPage(0);
  };

  // Reset Filters
  const handleResetFilters = () => {
    setSearch('');
    setSelectedCategory('');
    setSelectedBrand('');
    setSelectedStatus('');
    setPage(0);
  };

  const hasActiveFilters = Boolean(
    search || selectedCategory || selectedBrand || selectedStatus !== ''
  );

  // Status Badge Helper
  const renderStockStatusBadge = (item: ProductStock) => {
    if (item.isOutOfStock) {
      return (
        <Badge variant="danger" size="sm">
          <XCircle className="w-3 h-3 mr-1" />
          OUT_OF_STOCK
        </Badge>
      );
    }
    if (item.isLowStock) {
      return (
        <Badge variant="warning" size="sm">
          <AlertTriangle className="w-3 h-3 mr-1" />
          LOW_STOCK
        </Badge>
      );
    }
    return (
      <Badge variant="success" size="sm">
        <CheckCircle className="w-3 h-3 mr-1" />
        IN_STOCK
      </Badge>
    );
  };

  // Table Columns Definition
  const columns: Column<ProductStock>[] = [
    {
      key: 'productName',
      header: 'Product & SKU',
      sortable: true,
      render: (item) => (
        <div>
          <div className="font-bold text-slate-900 hover:text-indigo-600 transition">
            {item.productName}
          </div>
          <div className="text-xs text-slate-400 font-mono mt-0.5 flex items-center gap-2">
            <span>SKU: {item.sku}</span>
            {item.barcode && <span>• Barcode: {item.barcode}</span>}
          </div>
        </div>
      ),
    },
    {
      key: 'categoryName',
      header: 'Category & Brand',
      sortable: false,
      render: (item) => (
        <div className="text-xs">
          <div className="font-medium text-slate-800">{item.categoryName || 'Unassigned'}</div>
          <div className="text-slate-400">{item.brandName || 'Generic'}</div>
        </div>
      ),
    },
    {
      key: 'currentStock',
      header: 'Current Stock',
      sortable: true,
      render: (item) => {
        const isOut = item.isOutOfStock;
        const isLow = item.isLowStock;
        return (
          <div className="text-xs">
            <div
              className={`font-black text-sm ${
                isOut ? 'text-rose-600' : isLow ? 'text-amber-600' : 'text-slate-900'
              }`}
            >
              {item.currentStock} {item.unitSymbol || ''}
            </div>
            <div className="text-slate-400 text-[11px]">
              Min Stock: {item.minimumStock} {item.unitSymbol || ''}
            </div>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      sortable: false,
      render: (item) => renderStockStatusBadge(item),
    },
    {
      key: 'stockValue',
      header: 'Stock Value',
      sortable: false,
      render: (item) => (
        <div className="text-xs">
          <div className="font-bold text-slate-900">
            {formatCurrency(item.stockValueAtPurchasePrice)}
            <span className="text-[10px] text-slate-400 font-normal ml-1">(Cost)</span>
          </div>
          <div className="text-slate-400 text-[11px]">
            {formatCurrency(item.stockValueAtSellingPrice)} (Retail)
          </div>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (item) => (
        <div className="flex items-center justify-end gap-2">
          {onSelectProductHistory && (
            <button
              type="button"
              onClick={() => onSelectProductHistory(item.productId, item.productName)}
              title="View Stock Ledger History"
              className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
            >
              <History className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setAdjustmentProduct(item);
              setIsAdjustmentModalOpen(true);
            }}
            title="Adjust Stock"
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Adjust
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">Current Warehouse Inventory</h2>
          <p className="text-xs text-slate-500">
            Real-time quantity levels, safety thresholds, and valuation across all catalog items.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fetchStock()}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setAdjustmentProduct(null);
              setIsAdjustmentModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            New Adjustment
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <FilterBar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(0);
        }}
        searchPlaceholder="Search by product name, SKU, or barcode..."
        hasActiveFilters={hasActiveFilters}
        onReset={handleResetFilters}
      >
        {/* Category Filter */}
        <select
          value={selectedCategory}
          onChange={(e) => {
            setSelectedCategory(e.target.value);
            setPage(0);
          }}
          className="bg-slate-50 border border-slate-200 rounded-lg text-xs py-2 px-3 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium cursor-pointer"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        {/* Brand Filter */}
        <select
          value={selectedBrand}
          onChange={(e) => {
            setSelectedBrand(e.target.value);
            setPage(0);
          }}
          className="bg-slate-50 border border-slate-200 rounded-lg text-xs py-2 px-3 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium cursor-pointer"
        >
          <option value="">All Brands</option>
          {brands.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>

        {/* Stock Status Filter (IN_STOCK, LOW_STOCK, OUT_OF_STOCK) */}
        <select
          value={selectedStatus}
          onChange={(e) => {
            setSelectedStatus(e.target.value as StockStatus);
            setPage(0);
          }}
          className="bg-slate-50 border border-slate-200 rounded-lg text-xs py-2 px-3 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium cursor-pointer"
        >
          <option value="">All Stock Statuses</option>
          <option value="IN_STOCK">IN_STOCK (Optimal)</option>
          <option value="LOW_STOCK">LOW_STOCK (Below Safety)</option>
          <option value="OUT_OF_STOCK">OUT_OF_STOCK (Depleted)</option>
        </select>
      </FilterBar>

      {/* Main Table / View */}
      {errorMessage ? (
        <ErrorState message={errorMessage} onRetry={fetchStock} />
      ) : !isLoading && filteredContent.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8">
          <EmptyState
            title={hasActiveFilters ? 'No matching inventory items' : 'No inventory data found'}
            description={
              hasActiveFilters
                ? 'Try adjusting your search criteria, category, or stock status filters.'
                : 'Stock records will appear here once products are created and initial quantities are added.'
            }
            icon={<Boxes className="w-10 h-10 stroke-[1.5]" />}
            actionLabel={hasActiveFilters ? 'Clear Filters' : undefined}
            onAction={hasActiveFilters ? handleResetFilters : undefined}
          />
        </div>
      ) : (
        <div className="space-y-0">
          <Table<ProductStock>
            columns={columns}
            data={filteredContent}
            keyExtractor={(item) => item.productId}
            sortBy={sortBy}
            sortDirection={sortDirection}
            onSort={handleSort}
            isLoading={isLoading}
          />

          {stockPage && (
            <Pagination
              currentPage={stockPage.number}
              totalPages={stockPage.totalPages}
              totalElements={stockPage.totalElements}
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

      {/* Stock Adjustment Modal */}
      <StockAdjustment
        isOpen={isAdjustmentModalOpen}
        product={adjustmentProduct}
        onClose={() => {
          setIsAdjustmentModalOpen(false);
          setAdjustmentProduct(null);
        }}
        onSuccess={() => {
          fetchStock();
        }}
      />
    </div>
  );
};

export default StockList;
