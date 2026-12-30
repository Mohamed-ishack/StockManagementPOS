import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  Eye,
  Edit2,
  Trash2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Package,
} from 'lucide-react';
import productService, { type ProductFilterParams } from '../../services/productService';
import type { Product, PageResponse, CategoryOption, BrandOption } from '../../types';
import { Table, type Column } from '../../components/common/Table';
import Pagination from '../../components/common/Pagination';
import FilterBar from '../../components/common/FilterBar';
import Badge from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils';

export const ProductList: React.FC = () => {
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();

  // State
  const [productsPage, setProductsPage] = useState<PageResponse<Product> | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters state
  const [search, setSearch] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [selectedActive, setSelectedActive] = useState<string>('');
  const [page, setPage] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(10);
  const [sortBy, setSortBy] = useState<string>('createdAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Metadata dropdowns
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [brands, setBrands] = useState<BrandOption[]>([]);

  // Deletion modal state
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [forceDelete, setForceDelete] = useState<boolean>(false);
  const [deleteWarning, setDeleteWarning] = useState<string | null>(null);
  const [isStatusToggling, setIsStatusToggling] = useState<number | null>(null);

  // Load Categories and Brands for filters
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
        console.error('Failed to load filter metadata', err);
      }
    };
    loadMetadata();
  }, []);

  // Fetch products
  const fetchProducts = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const params: ProductFilterParams = {
        page,
        size: pageSize,
        sort: `${sortBy},${sortDirection}`,
      };

      if (search.trim()) params.search = search.trim();
      if (selectedCategory) params.categoryId = Number(selectedCategory);
      if (selectedBrand) params.brandId = Number(selectedBrand);
      if (selectedActive !== '') params.active = selectedActive === 'true';

      const data = await productService.getProducts(params);
      setProductsPage(data);
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        'Failed to load products. Please check server connectivity.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, sortBy, sortDirection, search, selectedCategory, selectedBrand, selectedActive]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Handle column sorting
  const handleSort = (columnKey: string) => {
    if (sortBy === columnKey) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(columnKey);
      setSortDirection('asc');
    }
    setPage(0);
  };

  // Reset all filters
  const handleResetFilters = () => {
    setSearch('');
    setSelectedCategory('');
    setSelectedBrand('');
    setSelectedActive('');
    setPage(0);
  };

  const hasActiveFilters = Boolean(
    search || selectedCategory || selectedBrand || selectedActive !== ''
  );

  // Status toggle handler
  const handleToggleStatus = async (product: Product, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setIsStatusToggling(product.id);
    try {
      const updated = await productService.toggleStatus(product.id, !product.active);
      success(`Product "${product.name}" is now ${updated.active ? 'Active' : 'Inactive'}.`);
      fetchProducts();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to update status';
      toastError(msg);
    } finally {
      setIsStatusToggling(null);
    }
  };

  // Delete product handler (supports standard and force delete)
  const handleDeleteProduct = async (forceParam?: boolean) => {
    if (!productToDelete) return;
    const isForce = forceParam !== undefined ? forceParam : forceDelete;
    setIsDeleting(true);
    setDeleteWarning(null);
    try {
      await productService.deleteProduct(productToDelete.id, isForce);
      success(`Product "${productToDelete.name}" deleted successfully.`);
      setProductToDelete(null);
      setForceDelete(false);
      setDeleteWarning(null);
      fetchProducts();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to delete product';
      setDeleteWarning(msg);
      if (!isForce) {
        setForceDelete(true);
      }
      toastError(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  // Deactivate instead handler
  const handleDeactivateInstead = async () => {
    if (!productToDelete) return;
    setIsDeleting(true);
    try {
      await productService.toggleStatus(productToDelete.id, false);
      success(`Product "${productToDelete.name}" deactivated successfully.`);
      setProductToDelete(null);
      setForceDelete(false);
      setDeleteWarning(null);
      fetchProducts();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to deactivate product';
      toastError(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  // Table columns definition
  const columns: Column<Product>[] = [
    {
      key: 'name',
      header: 'Product',
      sortable: true,
      render: (product) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center overflow-hidden">
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            ) : (
              <Package className="w-5 h-5 text-slate-400" />
            )}
          </div>
          <div className="min-w-0">
            <Link
              to={`/products/${product.id}`}
              className="font-semibold text-slate-900 hover:text-indigo-600 transition truncate block"
            >
              {product.name}
            </Link>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-mono">{product.sku}</span>
              {product.barcode && (
                <>
                  <span>•</span>
                  <span className="font-mono text-slate-400">{product.barcode}</span>
                </>
              )}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'categoryName',
      header: 'Category & Brand',
      sortable: false,
      render: (product) => (
        <div className="text-xs">
          <div className="font-medium text-slate-800">{product.categoryName || 'Unassigned'}</div>
          <div className="text-slate-400">{product.brandName || 'Generic'}</div>
        </div>
      ),
    },
    {
      key: 'sellingPrice',
      header: 'Pricing',
      sortable: true,
      render: (product) => (
        <div className="text-xs">
          <div className="font-semibold text-slate-900">
            {formatCurrency(product.sellingPrice)}
          </div>
          <div className="text-slate-400">
            Cost: {formatCurrency(product.purchasePrice)}
          </div>
        </div>
      ),
    },
    {
      key: 'currentStock',
      header: 'Stock Level',
      sortable: true,
      render: (product) => {
        const isOutOfStock = product.currentStock <= 0;
        const isLowStock = product.currentStock <= product.minimumStock;

        return (
          <div className="flex items-center gap-2">
            <span
              className={`font-semibold text-sm ${
                isOutOfStock
                  ? 'text-rose-600'
                  : isLowStock
                  ? 'text-amber-600'
                  : 'text-slate-800'
              }`}
            >
              {product.currentStock} {product.unitShortName || ''}
            </span>
            {isOutOfStock ? (
              <span title="Out of Stock">
                <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
              </span>
            ) : isLowStock ? (
              <span title={`Low stock alert (threshold: ${product.minimumStock})`}>
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
              </span>
            ) : null}
          </div>
        );
      },
    },
    {
      key: 'active',
      header: 'Status',
      sortable: true,
      render: (product) => (
        <button
          type="button"
          onClick={(e) => handleToggleStatus(product, e)}
          disabled={isStatusToggling === product.id}
          title={`Click to mark ${product.active ? 'Inactive' : 'Active'}`}
          className="group inline-flex items-center gap-1.5 cursor-pointer focus:outline-none"
        >
          <Badge
            variant={product.active ? 'success' : 'neutral'}
            size="sm"
            className="group-hover:opacity-80 transition cursor-pointer"
          >
            {product.active ? 'Active' : 'Inactive'}
          </Badge>
          {isStatusToggling === product.id && (
            <span className="text-[10px] text-slate-400 animate-pulse">updating...</span>
          )}
        </button>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (product) => (
        <div className="flex items-center justify-end gap-1.5">
          <Link
            to={`/products/${product.id}`}
            title="View Details"
            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
          >
            <Eye className="w-4 h-4" />
          </Link>
          <Link
            to={`/products/edit/${product.id}`}
            title="Edit Product"
            className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
          >
            <Edit2 className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={() => {
              setProductToDelete(product);
              setForceDelete(false);
              setDeleteWarning(null);
            }}
            title="Delete Product"
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Products</h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage your master inventory catalog, pricing tiers, and stock alerts.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => fetchProducts()}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition shadow-xs"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            to="/products/create"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm hover:shadow transition"
          >
            <Plus className="w-4 h-4" />
            Add Product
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
        searchPlaceholder="Search by name, SKU, or barcode..."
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

        {/* Status Filter */}
        <select
          value={selectedActive}
          onChange={(e) => {
            setSelectedActive(e.target.value);
            setPage(0);
          }}
          className="bg-slate-50 border border-slate-200 rounded-lg text-xs py-2 px-3 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium cursor-pointer"
        >
          <option value="">All Statuses</option>
          <option value="true">Active Only</option>
          <option value="false">Inactive Only</option>
        </select>
      </FilterBar>

      {/* Main Content Area */}
      {errorMessage ? (
        <ErrorState message={errorMessage} onRetry={fetchProducts} />
      ) : !isLoading && productsPage?.content.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8">
          <EmptyState
            title={hasActiveFilters ? 'No matching products found' : 'No products in catalog'}
            description={
              hasActiveFilters
                ? 'Try adjusting your search query or clear the active filters to see more results.'
                : 'Get started by creating your very first catalog product with SKU and pricing.'
            }
            actionLabel={hasActiveFilters ? 'Clear Filters' : 'Create Product'}
            onAction={
              hasActiveFilters ? handleResetFilters : () => navigate('/products/create')
            }
          />
        </div>
      ) : (
        <div className="space-y-0">
          <Table<Product>
            columns={columns}
            data={productsPage?.content || []}
            keyExtractor={(item) => item.id}
            sortBy={sortBy}
            sortDirection={sortDirection}
            onSort={handleSort}
            isLoading={isLoading}
          />

          {productsPage && (
            <Pagination
              currentPage={productsPage.number}
              totalPages={productsPage.totalPages}
              totalElements={productsPage.totalElements}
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

      {/* Delete / Deactivate Modal */}
      {productToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-lg p-6 bg-white rounded-2xl shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-3 bg-rose-100 text-rose-600 rounded-xl shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-bold text-slate-900">Delete Product</h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  Permanently remove this product from inventory and database.
                </p>
              </div>
            </div>

            {/* Product Summary Card */}
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/70 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900 truncate">{productToDelete.name}</span>
                <Badge variant={productToDelete.active ? 'success' : 'neutral'} size="sm">
                  {productToDelete.active ? 'Active' : 'Inactive'}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-mono">
                <span>SKU: {productToDelete.sku}</span>
                <span>Stock: {productToDelete.currentStock} {productToDelete.unitShortName || ''}</span>
                <span>Price: {formatCurrency(productToDelete.sellingPrice)}</span>
              </div>
            </div>

            {/* Warning or Error Notification */}
            {deleteWarning ? (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 space-y-2">
                <div className="flex items-center gap-2 font-semibold">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>Transaction Records Detected</span>
                </div>
                <p>{deleteWarning}</p>
                <p className="text-slate-600">
                  Enable <strong>Force Delete</strong> below to permanently delete the product along with its transaction items, or choose <strong>Deactivate Instead</strong> to keep records.
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-600">
                Are you sure you want to delete this product? This action cannot be undone.
              </p>
            )}

            {/* Force delete option */}
            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100/70 cursor-pointer transition">
              <input
                type="checkbox"
                checked={forceDelete}
                onChange={(e) => setForceDelete(e.target.checked)}
                className="mt-0.5 rounded text-rose-600 focus:ring-rose-500 h-4 w-4 border-slate-300"
              />
              <div className="text-xs">
                <span className="font-semibold text-slate-800 block">
                  Force Delete (cascade delete transaction line items & movements)
                </span>
                <span className="text-slate-500 block mt-0.5">
                  Check this if this product has historical transactions (sales, purchases, movements) and you want to permanently erase everything.
                </span>
              </div>
            </label>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-2">
              <div>
                {productToDelete.active && (
                  <button
                    type="button"
                    onClick={handleDeactivateInstead}
                    disabled={isDeleting}
                    className="px-3.5 py-2 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl transition disabled:opacity-50"
                  >
                    Deactivate Instead
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setProductToDelete(null);
                    setForceDelete(false);
                    setDeleteWarning(null);
                  }}
                  disabled={isDeleting}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteProduct()}
                  disabled={isDeleting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-xs transition disabled:opacity-50"
                >
                  {isDeleting && (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  )}
                  <span>{forceDelete ? 'Force Delete Permanently' : 'Delete Product'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductList;
