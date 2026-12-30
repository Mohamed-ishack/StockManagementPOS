import React from 'react';
import {
  Calendar,
  Search,
  RotateCcw,
  Filter,
  CheckSquare,
  Square,
  Sparkles,
} from 'lucide-react';
import type {
  ReportCategory,
  ReportFilter,
  Product,
  CategoryOption,
  SupplierOption,
  CustomerOption,
  PaymentMethod,
  SaleStatus,
  PurchaseStatus,
  StockMovementType,
} from '../../types';

interface BrandOption {
  id: number;
  name: string;
}

interface ReportFilterBarProps {
  category: ReportCategory;
  filter: ReportFilter;
  onFilterChange: (updated: ReportFilter) => void;
  onSearch: () => void;
  onReset: () => void;
  isLoading?: boolean;
  products?: Product[];
  categories?: CategoryOption[];
  brands?: BrandOption[];
  suppliers?: SupplierOption[];
  customers?: CustomerOption[];
}

export const ReportFilterBar: React.FC<ReportFilterBarProps> = ({
  category,
  filter,
  onFilterChange,
  onSearch,
  onReset,
  isLoading = false,
  products = [],
  categories = [],
  brands = [],
  suppliers = [],
  customers = [],
}) => {
  const handleChange = (key: keyof ReportFilter, value: any) => {
    onFilterChange({
      ...filter,
      [key]: value === '' ? undefined : value,
    });
  };

  // Date range shortcut helpers
  const setDateShortcut = (daysAgo: number | 'today' | 'month' | 'year' | 'all') => {
    const today = new Date();
    const formatDate = (d: Date) => d.toISOString().split('T')[0];

    if (daysAgo === 'all') {
      onFilterChange({ ...filter, startDate: undefined, endDate: undefined });
      return;
    }

    if (daysAgo === 'today') {
      const todayStr = formatDate(today);
      onFilterChange({ ...filter, startDate: todayStr, endDate: todayStr });
      return;
    }

    if (daysAgo === 'month') {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
      onFilterChange({ ...filter, startDate: formatDate(firstDay), endDate: formatDate(today) });
      return;
    }

    if (daysAgo === 'year') {
      const firstDayOfYear = new Date(today.getFullYear(), 0, 1);
      onFilterChange({ ...filter, startDate: formatDate(firstDayOfYear), endDate: formatDate(today) });
      return;
    }

    if (typeof daysAgo === 'number') {
      const past = new Date();
      past.setDate(today.getDate() - daysAgo);
      onFilterChange({ ...filter, startDate: formatDate(past), endDate: formatDate(today) });
    }
  };

  // Determine which filters are relevant for the selected category
  const showDateRange = category !== 'STOCK' && category !== 'PRODUCT';
  const showProduct = ['SALES', 'PURCHASE', 'STOCK', 'PROFIT'].includes(category);
  const showCategory = ['SALES', 'PURCHASE', 'STOCK', 'PRODUCT', 'EXPENSE', 'PROFIT'].includes(category);
  const showBrand = ['STOCK', 'PRODUCT'].includes(category);
  const showCustomer = ['SALES', 'CUSTOMER', 'INVOICE'].includes(category);
  const showSupplier = ['PURCHASE', 'SUPPLIER'].includes(category);
  const showPaymentMode = ['SALES', 'PURCHASE', 'PAYMENT', 'EXPENSE', 'INVOICE'].includes(category);
  const showSaleStatus = ['SALES', 'INVOICE'].includes(category);
  const showPurchaseStatus = ['PURCHASE'].includes(category);
  const showMovementType = ['STOCK'].includes(category);
  const showCashier = ['SALES', 'PAYMENT', 'INVOICE'].includes(category);
  const showSearch = ['STOCK', 'PRODUCT', 'SALES', 'PURCHASE'].includes(category);
  const showIncludeInactive = ['STOCK', 'PRODUCT', 'CUSTOMER', 'SUPPLIER'].includes(category);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs transition space-y-4"
    >
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
            <Filter className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Filter Parameters
            </h3>
            <p className="text-[11px] text-slate-500">
              Refine results for {category.replace('_', ' ')}
            </p>
          </div>
        </div>

        {/* Quick Date Shortcuts for Small Shop */}
        {showDateRange && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-slate-400 font-medium mr-1 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-indigo-500" /> Quick:
            </span>
            <button
              type="button"
              onClick={() => setDateShortcut('today')}
              className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-600 font-medium transition"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setDateShortcut(7)}
              className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-600 font-medium transition"
            >
              Last 7 Days
            </button>
            <button
              type="button"
              onClick={() => setDateShortcut('month')}
              className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-600 font-medium transition"
            >
              This Month
            </button>
            <button
              type="button"
              onClick={() => setDateShortcut(30)}
              className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-600 font-medium transition"
            >
              Last 30 Days
            </button>
            <button
              type="button"
              onClick={() => setDateShortcut('year')}
              className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-600 font-medium transition"
            >
              This Year
            </button>
            <button
              type="button"
              onClick={() => setDateShortcut('all')}
              className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-600 font-medium transition"
            >
              All Time
            </button>
          </div>
        )}
      </div>

      {/* Dynamic Filter Inputs Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
        {/* From Date */}
        {showDateRange && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              From Date
            </label>
            <input
              type="date"
              value={filter.startDate || ''}
              onChange={(e) => handleChange('startDate', e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition bg-slate-50/50"
            />
          </div>
        )}

        {/* To Date */}
        {showDateRange && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              To Date
            </label>
            <input
              type="date"
              value={filter.endDate || ''}
              onChange={(e) => handleChange('endDate', e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition bg-slate-50/50"
            />
          </div>
        )}

        {/* Product Filter */}
        {showProduct && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Product
            </label>
            <select
              value={filter.productId ? String(filter.productId) : ''}
              onChange={(e) => handleChange('productId', e.target.value ? Number(e.target.value) : undefined)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition bg-slate-50/50"
            >
              <option value="">All Products</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Category Filter */}
        {showCategory && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Category
            </label>
            <select
              value={filter.categoryId ? String(filter.categoryId) : ''}
              onChange={(e) => handleChange('categoryId', e.target.value ? Number(e.target.value) : undefined)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition bg-slate-50/50"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Brand Filter */}
        {showBrand && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Brand
            </label>
            <select
              value={filter.brandId ? String(filter.brandId) : ''}
              onChange={(e) => handleChange('brandId', e.target.value ? Number(e.target.value) : undefined)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition bg-slate-50/50"
            >
              <option value="">All Brands</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Customer Filter */}
        {showCustomer && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Customer
            </label>
            <select
              value={filter.customerId ? String(filter.customerId) : ''}
              onChange={(e) => handleChange('customerId', e.target.value ? Number(e.target.value) : undefined)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition bg-slate-50/50"
            >
              <option value="">All Customers</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.phone})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Supplier Filter */}
        {showSupplier && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Supplier
            </label>
            <select
              value={filter.supplierId ? String(filter.supplierId) : ''}
              onChange={(e) => handleChange('supplierId', e.target.value ? Number(e.target.value) : undefined)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition bg-slate-50/50"
            >
              <option value="">All Suppliers</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} {s.companyName ? `(${s.companyName})` : ''}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Payment Mode Filter */}
        {showPaymentMode && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Payment Mode
            </label>
            <select
              value={filter.paymentMethod || ''}
              onChange={(e) => handleChange('paymentMethod', (e.target.value as PaymentMethod) || undefined)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition bg-slate-50/50"
            >
              <option value="">All Payment Modes</option>
              <option value="CASH">Cash</option>
              <option value="UPI">UPI / GPay</option>
              <option value="CARD">Card</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
            </select>
          </div>
        )}

        {/* Sale Status */}
        {showSaleStatus && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Sale Status
            </label>
            <select
              value={filter.saleStatus || ''}
              onChange={(e) => handleChange('saleStatus', (e.target.value as SaleStatus) || undefined)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition bg-slate-50/50"
            >
              <option value="">All Statuses</option>
              <option value="COMPLETED">Completed</option>
              <option value="PENDING">Pending</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="VOID">Void</option>
            </select>
          </div>
        )}

        {/* Purchase Status */}
        {showPurchaseStatus && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Purchase Status
            </label>
            <select
              value={filter.purchaseStatus || ''}
              onChange={(e) => handleChange('purchaseStatus', (e.target.value as PurchaseStatus) || undefined)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition bg-slate-50/50"
            >
              <option value="">All Statuses</option>
              <option value="RECEIVED">Received</option>
              <option value="ORDERED">Ordered</option>
              <option value="DRAFT">Draft</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        )}

        {/* Stock Movement Type */}
        {showMovementType && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Movement Type
            </label>
            <select
              value={filter.movementType || ''}
              onChange={(e) => handleChange('movementType', (e.target.value as StockMovementType) || undefined)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition bg-slate-50/50"
            >
              <option value="">All Movement Types</option>
              <option value="OPENING_STOCK">Opening Stock</option>
              <option value="PURCHASE">Purchase</option>
              <option value="SALE">Sale</option>
              <option value="SALES_RETURN">Sales Return</option>
              <option value="PURCHASE_RETURN">Purchase Return</option>
              <option value="ADJUSTMENT_IN">Adjustment In</option>
              <option value="ADJUSTMENT_OUT">Adjustment Out</option>
              <option value="DAMAGE">Damage</option>
              <option value="TRANSFER_IN">Transfer In</option>
              <option value="TRANSFER_OUT">Transfer Out</option>
            </select>
          </div>
        )}

        {/* Cashier / User */}
        {showCashier && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Cashier / User
            </label>
            <input
              type="text"
              placeholder="Search user..."
              value={filter.cashier || ''}
              onChange={(e) => handleChange('cashier', e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition bg-slate-50/50"
            />
          </div>
        )}

        {/* Text Search Filter */}
        {showSearch && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              Keyword / SKU / Barcode
            </label>
            <input
              type="text"
              placeholder="Search name, SKU, barcode..."
              value={filter.search || ''}
              onChange={(e) => handleChange('search', e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition bg-slate-50/50"
            />
          </div>
        )}

        {/* Include Inactive Checkbox */}
        {showIncludeInactive && (
          <div className="flex items-center pt-6">
            <button
              type="button"
              onClick={() => handleChange('includeInactive', !filter.includeInactive)}
              className="flex items-center gap-2 text-xs font-semibold text-slate-700 select-none cursor-pointer"
            >
              {filter.includeInactive ? (
                <CheckSquare className="w-4 h-4 text-indigo-600" />
              ) : (
                <Square className="w-4 h-4 text-slate-400" />
              )}
              <span>Include Inactive Records</span>
            </button>
          </div>
        )}
      </div>

      {/* Action Buttons: Apply Filter & Reset */}
      <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-50 border border-slate-200 hover:bg-slate-100 hover:text-slate-800 rounded-xl transition shadow-2xs"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>RESET</span>
        </button>

        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-50 rounded-xl transition shadow-sm shadow-indigo-600/20"
        >
          {isLoading ? (
            <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <Search className="w-3.5 h-3.5" />
          )}
          <span>SEARCH / APPLY</span>
        </button>
      </div>
    </form>
  );
};

export default ReportFilterBar;
