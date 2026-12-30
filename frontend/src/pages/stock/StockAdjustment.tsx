import React, { useState, useEffect } from 'react';
import {
  X,
  AlertTriangle,
  ArrowRight,
  Save,
  Boxes,
  ShieldAlert,
} from 'lucide-react';
import stockService from '../../services/stockService';
import productService from '../../services/productService';
import type { ProductStock, StockMovementType, StockAdjustmentRequest, Product } from '../../types';
import FormField from '../../components/common/FormField';
import { useToast } from '../../context/ToastContext';

interface StockAdjustmentProps {
  isOpen: boolean;
  product?: ProductStock | null;
  onClose: () => void;
  onSuccess: () => void;
}

const ADJUSTMENT_TYPES: { value: StockMovementType; label: string; isIncrease: boolean; description: string }[] = [
  { value: 'ADJUSTMENT_IN', label: 'Adjustment In (+)', isIncrease: true, description: 'Surplus found during physical count' },
  { value: 'ADJUSTMENT_OUT', label: 'Adjustment Out (-)', isIncrease: false, description: 'Discrepancy / inventory shrinkage' },
  { value: 'DAMAGE', label: 'Damaged / Expired (-)', isIncrease: false, description: 'Broken, expired or defective units' },
  { value: 'TRANSFER_IN', label: 'Transfer In (+)', isIncrease: true, description: 'Inbound stock from other location' },
  { value: 'TRANSFER_OUT', label: 'Transfer Out (-)', isIncrease: false, description: 'Outbound stock to other branch' },
  { value: 'OPENING_STOCK', label: 'Opening Stock (+)', isIncrease: true, description: 'Initial inventory baseline initialization' },
];

export const StockAdjustment: React.FC<StockAdjustmentProps> = ({
  isOpen,
  product,
  onClose,
  onSuccess,
}) => {
  const { success, error: toastError } = useToast();

  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<number>(product?.productId || 0);
  const [selectedProductDetails, setSelectedProductDetails] = useState<ProductStock | null>(product || null);

  const [movementType, setMovementType] = useState<StockMovementType>('ADJUSTMENT_IN');
  const [quantity, setQuantity] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [remarks, setRemarks] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Load product catalog if not pre-selected
  useEffect(() => {
    if (!product && isOpen) {
      const fetchCatalog = async () => {
        try {
          const res = await productService.getProducts({ size: 100, active: true });
          setAllProducts(res.content);
          if (res.content.length > 0 && selectedProductId === 0) {
            setSelectedProductId(res.content[0].id);
          }
        } catch (err) {
          console.error('Failed to load products for adjustment', err);
        }
      };
      fetchCatalog();
    }
  }, [product, isOpen, selectedProductId]);

  // Sync selected product details
  useEffect(() => {
    if (product) {
      setSelectedProductDetails(product);
      setSelectedProductId(product.productId);
    } else if (selectedProductId > 0) {
      const loadStock = async () => {
        try {
          const details = await stockService.getProductStock(selectedProductId);
          setSelectedProductDetails(details);
        } catch (err) {
          console.error('Failed to load product stock details', err);
        }
      };
      loadStock();
    }
  }, [product, selectedProductId]);

  if (!isOpen) return null;

  const currentStock = selectedProductDetails?.currentStock || 0;
  const numQty = parseFloat(quantity) || 0;
  const selectedTypeObj = ADJUSTMENT_TYPES.find((t) => t.value === movementType);
  const isIncrease = selectedTypeObj?.isIncrease ?? true;
  const calculatedNewStock = isIncrease ? currentStock + numQty : currentStock - numQty;
  const isNegativeStock = !isIncrease && calculatedNewStock < 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedProductId) {
      toastError('Please select a valid product.');
      return;
    }
    if (numQty <= 0) {
      toastError('Adjustment quantity must be greater than zero.');
      return;
    }
    if (!isIncrease && numQty > currentStock) {
      toastError(
        `Cannot deduct ${numQty} units. Only ${currentStock} units available in stock!`
      );
      return;
    }
    if (!reason.trim()) {
      toastError('Adjustment reason is mandatory to prevent silent stock changes.');
      return;
    }
    if (!remarks.trim()) {
      toastError('Audit remarks are required to maintain traceability.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: StockAdjustmentRequest = {
        productId: selectedProductId,
        movementType,
        quantity: numQty,
        reason: reason.trim(),
        remarks: remarks.trim(),
      };

      await stockService.adjustStock(payload);
      success(`Stock adjusted successfully for ${selectedProductDetails?.productName || 'product'}!`);
      // Reset form
      setQuantity('');
      setReason('');
      setRemarks('');
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        'Failed to adjust stock. Please verify inventory balance and try again.';
      toastError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        {/* Modal Header */}
        <div className="p-5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-100 text-indigo-700 rounded-xl">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Manual Stock Adjustment</h2>
              <p className="text-xs text-slate-500">
                Audit-traceable inventory adjustment. All changes produce a permanent ledger record.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Product Info Display or Selection */}
          {product ? (
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
              <div>
                <span className="text-slate-400 block font-mono">PRODUCT IDENTIFIER</span>
                <span className="font-bold text-slate-900 text-sm">{product.productName}</span>
                <span className="text-slate-500 block font-mono">SKU: {product.sku}</span>
              </div>
              <div className="text-right">
                <span className="text-slate-400 block font-mono">CURRENT STOCK</span>
                <span className="font-extrabold text-base text-slate-900">
                  {currentStock} {product.unitSymbol || ''}
                </span>
              </div>
            </div>
          ) : (
            <FormField label="Select Product" required id="productId">
              <select
                id="productId"
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(Number(e.target.value))}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              >
                {allProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku}) - Current: {p.currentStock}
                  </option>
                ))}
              </select>
            </FormField>
          )}

          {/* Movement Type */}
          <FormField label="Adjustment Movement Type" required id="movementType">
            <select
              id="movementType"
              value={movementType}
              onChange={(e) => setMovementType(e.target.value as StockMovementType)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
            >
              {ADJUSTMENT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label} - {t.description}
                </option>
              ))}
            </select>
          </FormField>

          {/* Quantity */}
          <FormField label="Adjustment Quantity" required id="quantity">
            <input
              id="quantity"
              type="number"
              min="0.001"
              step="any"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="e.g. 10"
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-base font-bold text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </FormField>

          {/* Live Preview Comparison */}
          {numQty > 0 && (
            <div
              className={`p-3.5 rounded-xl border flex items-center justify-between text-xs transition ${
                isNegativeStock
                  ? 'bg-rose-50 border-rose-200 text-rose-900'
                  : 'bg-indigo-50 border-indigo-200 text-indigo-900'
              }`}
            >
              <div className="text-center flex-1">
                <span className="text-[11px] font-medium opacity-80 block">PREVIOUS STOCK</span>
                <span className="font-bold text-sm">{currentStock}</span>
              </div>
              <div className="flex items-center gap-1 font-bold text-xs">
                <span>{isIncrease ? `+${numQty}` : `-${numQty}`}</span>
                <ArrowRight className="w-4 h-4 mx-1" />
              </div>
              <div className="text-center flex-1">
                <span className="text-[11px] font-medium opacity-80 block">NEW PROJECTED STOCK</span>
                <span className="font-extrabold text-sm">{calculatedNewStock}</span>
              </div>
            </div>
          )}

          {isNegativeStock && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>
                Invalid stock deduction: Resulting quantity cannot fall below zero. Available stock: {currentStock}.
              </span>
            </div>
          )}

          {/* Reason (Mandatory) */}
          <FormField
            label="Adjustment Reason"
            required
            helpText="Summary reason (e.g. Physical audit recount, Transit damage)"
            id="reason"
          >
            <input
              id="reason"
              type="text"
              maxLength={100}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Physical inventory count variance"
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </FormField>

          {/* Remarks (Mandatory for audit traceability) */}
          <FormField
            label="Audit Remarks & Context"
            required
            helpText="Mandatory explanation to prevent silent or unauthorized stock updates"
            id="remarks"
          >
            <textarea
              id="remarks"
              rows={2}
              maxLength={255}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Verified by Store Manager during monthly quarterly audit. Physical count matched 95 units."
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none"
            />
          </FormField>

          <div className="pt-2 text-[11px] text-slate-400 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
            Silent stock changes are strictly prohibited. This operation is audited with your username.
          </div>

          {/* Modal Footer Actions */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isNegativeStock || numQty <= 0 || !reason.trim() || !remarks.trim()}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Commit Adjustment</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StockAdjustment;
