import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Edit2,
  Trash2,
  Package,
  Barcode,
  Layers,
  Tag,
  DollarSign,
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import productService from '../../services/productService';
import type { Product } from '../../types';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorState } from '../../components/common/ErrorState';
import Badge from '../../components/common/Badge';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate } from '../../utils';

export const ProductDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [forceDelete, setForceDelete] = useState<boolean>(false);
  const [deleteWarning, setDeleteWarning] = useState<string | null>(null);
  const [isTogglingStatus, setIsTogglingStatus] = useState<boolean>(false);

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id) return;
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const data = await productService.getProductById(Number(id));
        setProduct(data);
      } catch (err: unknown) {
        const msg =
          (err as { message?: string })?.message ||
          'Failed to load product details.';
        setErrorMessage(msg);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  const handleToggleStatus = async () => {
    if (!product) return;
    setIsTogglingStatus(true);
    try {
      const updated = await productService.toggleStatus(product.id, !product.active);
      setProduct(updated);
      success(`Product "${product.name}" is now marked as ${updated.active ? 'Active' : 'Inactive'}.`);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to update product status';
      toastError(msg);
    } finally {
      setIsTogglingStatus(false);
    }
  };

  const handleDelete = async (forceParam?: boolean) => {
    if (!product) return;
    const isForce = forceParam !== undefined ? forceParam : forceDelete;
    setIsDeleting(true);
    setDeleteWarning(null);
    try {
      await productService.deleteProduct(product.id, isForce);
      success(`Product "${product.name}" was deleted successfully.`);
      setIsDeleteDialogOpen(false);
      navigate('/products');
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

  if (isLoading) {
    return (
      <div className="py-20">
        <LoadingSpinner message="Loading product details..." />
      </div>
    );
  }

  if (errorMessage || !product) {
    return (
      <div className="max-w-4xl mx-auto py-12">
        <ErrorState
          message={errorMessage || 'Product not found.'}
          onRetry={() => navigate('/products')}
        />
      </div>
    );
  }

  const isOutOfStock = product.currentStock <= 0;
  const isLowStock = product.currentStock <= product.minimumStock;
  const grossProfitMargin =
    product.sellingPrice > 0
      ? (((product.sellingPrice - product.purchasePrice) / product.sellingPrice) * 100).toFixed(1)
      : '0.0';

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Top Header & Action Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/products"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition"
            title="Back to Products"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                {product.name}
              </h1>
              <Badge variant={product.active ? 'success' : 'neutral'}>
                {product.active ? 'Active' : 'Inactive'}
              </Badge>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 font-mono">
              SKU: {product.sku} {product.barcode ? `• Barcode: ${product.barcode}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to={`/products/edit/${product.id}`}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 shadow-xs transition"
          >
            <Edit2 className="w-4 h-4 text-slate-500" />
            Edit
          </Link>
          <button
            type="button"
            onClick={handleToggleStatus}
            disabled={isTogglingStatus}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl border transition ${
              product.active
                ? 'text-amber-700 bg-amber-50 border-amber-200 hover:bg-amber-100'
                : 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
            }`}
          >
            {product.active ? <XCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            {isTogglingStatus ? 'Updating...' : product.active ? 'Deactivate' : 'Activate'}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsDeleteDialogOpen(true);
              setForceDelete(false);
              setDeleteWarning(null);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100 transition"
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </button>
        </div>
      </div>

      {/* Main Grid Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Metadata & Commercials */}
        <div className="lg:col-span-2 space-y-6">
          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-medium text-slate-500">Current Stock</span>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span
                  className={`text-xl font-bold ${
                    isOutOfStock
                      ? 'text-rose-600'
                      : isLowStock
                      ? 'text-amber-600'
                      : 'text-slate-900'
                  }`}
                >
                  {product.currentStock}
                </span>
                <span className="text-xs text-slate-500">{product.unitShortName}</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-medium text-slate-500">Selling Price</span>
              <div className="mt-1 text-xl font-bold text-slate-900">
                {formatCurrency(product.sellingPrice)}
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-medium text-slate-500">Cost Price</span>
              <div className="mt-1 text-xl font-bold text-slate-700">
                {formatCurrency(product.purchasePrice)}
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
              <span className="text-xs font-medium text-slate-500">Gross Margin</span>
              <div className="mt-1 text-xl font-bold text-emerald-600">
                {grossProfitMargin}%
              </div>
            </div>
          </div>

          {/* Core Specifications */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-6">
            <h2 className="text-base font-bold text-slate-800">Product Specifications</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6 text-sm">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-slate-100 text-slate-600">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs text-slate-400 block">Category</span>
                  <span className="font-semibold text-slate-800">
                    {product.categoryName || 'Unassigned'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-slate-100 text-slate-600">
                  <Tag className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs text-slate-400 block">Brand</span>
                  <span className="font-semibold text-slate-800">
                    {product.brandName || 'Generic'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-slate-100 text-slate-600">
                  <Package className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs text-slate-400 block">Unit of Measure</span>
                  <span className="font-semibold text-slate-800">
                    {product.unitName} ({product.unitShortName})
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-slate-100 text-slate-600">
                  <DollarSign className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs text-slate-400 block">GST / Tax Rate</span>
                  <span className="font-semibold text-slate-800">{product.taxPercentage}%</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-slate-100 text-slate-600">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs text-slate-400 block">Minimum Stock Threshold</span>
                  <span className="font-semibold text-slate-800">
                    {product.minimumStock} {product.unitShortName}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-slate-100 text-slate-600">
                  <Barcode className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs text-slate-400 block">Barcode / UPC</span>
                  <span className="font-mono text-slate-800">
                    {product.barcode || 'None registered'}
                  </span>
                </div>
              </div>
            </div>

            {product.description && (
              <div className="pt-4 border-t border-slate-100">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-2">
                  Description
                </span>
                <p className="text-sm text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100">
                  {product.description}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (1 Col): Image & System Audit */}
        <div className="space-y-6">
          {/* Product Media Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
            <h2 className="text-base font-bold text-slate-800 mb-4">Product Visual</h2>
            <div className="w-full aspect-square rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden">
              {product.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="w-full h-full object-contain p-2"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              ) : (
                <div className="flex flex-col items-center text-slate-400">
                  <Package className="w-12 h-12 mb-2 stroke-1" />
                  <span className="text-xs">No media preview</span>
                </div>
              )}
            </div>
          </div>

          {/* System Audit Information */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-800">Audit Information</h2>

            <div className="space-y-3 text-xs text-slate-500">
              <div className="flex items-center justify-between py-1 border-b border-slate-100">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" /> Created At
                </span>
                <span className="font-medium text-slate-800">{formatDate(product.createdAt)}</span>
              </div>

              <div className="flex items-center justify-between py-1 border-b border-slate-100">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" /> Last Updated
                </span>
                <span className="font-medium text-slate-800">{formatDate(product.updatedAt)}</span>
              </div>

              <div className="flex items-center justify-between py-1">
                <span>Record Status</span>
                <span className="flex items-center gap-1 font-semibold text-emerald-600">
                  {product.active ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" /> Active for Operations
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3.5 h-3.5 text-rose-500" /> Inactive / Archived
                    </>
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Product Modal */}
      {isDeleteDialogOpen && (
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
                <span className="font-semibold text-slate-900 truncate">{product.name}</span>
                <Badge variant={product.active ? 'success' : 'neutral'} size="sm">
                  {product.active ? 'Active' : 'Inactive'}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-mono">
                <span>SKU: {product.sku}</span>
                <span>Stock: {product.currentStock} {product.unitShortName || ''}</span>
                <span>Price: {formatCurrency(product.sellingPrice)}</span>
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
                {product.active && (
                  <button
                    type="button"
                    onClick={async () => {
                      setIsDeleteDialogOpen(false);
                      await handleToggleStatus();
                    }}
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
                    setIsDeleteDialogOpen(false);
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
                  onClick={() => handleDelete()}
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

export default ProductDetails;
