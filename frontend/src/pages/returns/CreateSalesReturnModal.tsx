import React, { useState, useEffect } from 'react';
import { X, RotateCcw, AlertCircle, CheckCircle2 } from 'lucide-react';
import type {
  SalesReturnRequest,
  SalesReturnResponse,
  SaleResponse,
  ReturnItemAction,
} from '../../types';
import returnService from '../../services/returnService';
import saleService from '../../services/saleService';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils';

interface CreateSalesReturnModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: (savedReturn: SalesReturnResponse) => void;
}

interface ReturnItemState {
  productId: number;
  productName: string;
  sku: string;
  originalQty: number;
  unitPrice: number;
  quantity: number;
  action: ReturnItemAction;
  selected: boolean;
}

export const CreateSalesReturnModal: React.FC<CreateSalesReturnModalProps> = ({
  isOpen,
  onClose,
  onSaved,
}) => {
  const { success, error: toastError } = useToast();

  const [returnNumber, setReturnNumber] = useState('');
  const [returnDate, setReturnDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [reason, setReason] = useState('');

  // Sales selection
  const [salesList, setSalesList] = useState<SaleResponse[]>([]);
  const [selectedSaleId, setSelectedSaleId] = useState<number | null>(null);
  const [selectedSale, setSelectedSale] = useState<SaleResponse | null>(null);
  const [isLoadingSales, setIsLoadingSales] = useState(false);
  const [isLoadingSaleDetails, setIsLoadingSaleDetails] = useState(false);

  // Return items
  const [items, setItems] = useState<ReturnItemState[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Initialize
  useEffect(() => {
    if (isOpen) {
      const randomCode = Math.floor(1000 + Math.random() * 9000);
      const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
      setReturnNumber(`SR-${datePart}-${randomCode}`);
      setReturnDate(new Date().toISOString().split('T')[0]);
      setReason('');
      setSelectedSaleId(null);
      setSelectedSale(null);
      setItems([]);
      setFormError(null);

      // Load recent sales
      const loadRecentSales = async () => {
        setIsLoadingSales(true);
        try {
          const res = await saleService.getSales({ size: 50, sort: 'createdAt,desc' });
          // Filter out void sales
          setSalesList(res.content.filter((s) => s.status !== 'VOID'));
        } catch (err) {
          console.error('Failed to load sales list', err);
        } finally {
          setIsLoadingSales(false);
        }
      };
      loadRecentSales();
    }
  }, [isOpen]);

  // When sale is selected, fetch full details to get all line items
  useEffect(() => {
    if (!selectedSaleId) {
      setSelectedSale(null);
      setItems([]);
      return;
    }

    const fetchDetails = async () => {
      setIsLoadingSaleDetails(true);
      try {
        const fullSale = await saleService.getSaleById(selectedSaleId);
        setSelectedSale(fullSale);
        const mappedItems: ReturnItemState[] = (fullSale.items || []).map((item) => ({
          productId: item.productId,
          productName: item.productName,
          sku: item.productSku,
          originalQty: item.quantity,
          unitPrice: item.sellingPrice,
          quantity: item.quantity,
          action: 'RESTOCK',
          selected: true,
        }));
        setItems(mappedItems);
      } catch (err) {
        console.error('Failed to load sale details', err);
        setFormError('Failed to load items for the selected sale.');
      } finally {
        setIsLoadingSaleDetails(false);
      }
    };
    fetchDetails();
  }, [selectedSaleId]);

  if (!isOpen) return null;

  // Toggle item selected
  const handleToggleItem = (index: number) => {
    setItems((prev) =>
      prev.map((it, idx) => (idx === index ? { ...it, selected: !it.selected } : it))
    );
  };

  // Update item return quantity
  const handleQuantityChange = (index: number, val: number) => {
    setItems((prev) =>
      prev.map((it, idx) => {
        if (idx !== index) return it;
        const validVal = Math.max(0.001, Math.min(val, it.originalQty));
        return { ...it, quantity: validVal };
      })
    );
  };

  // Update item action
  const handleActionChange = (index: number, action: ReturnItemAction) => {
    setItems((prev) =>
      prev.map((it, idx) => (idx === index ? { ...it, action } : it))
    );
  };

  // Calculate estimated total refund
  const estimatedRefund = items
    .filter((it) => it.selected)
    .reduce((sum, it) => sum + it.quantity * it.unitPrice, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedSaleId) {
      setFormError('Please select a sale invoice to return items from.');
      return;
    }

    if (!returnNumber.trim()) {
      setFormError('Return number is required.');
      return;
    }

    if (!reason.trim()) {
      setFormError('Please provide a reason for the customer return.');
      return;
    }

    const selectedItems = items.filter((it) => it.selected && it.quantity > 0);
    if (selectedItems.length === 0) {
      setFormError('Please select at least one item to return.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    const payload: SalesReturnRequest = {
      returnNumber: returnNumber.trim(),
      saleId: selectedSaleId,
      returnDate,
      reason: reason.trim(),
      items: selectedItems.map((it) => ({
        productId: it.productId,
        quantity: it.quantity,
        action: it.action,
      })),
    };

    try {
      const created = await returnService.createSalesReturn(payload);
      success(`Sales return "${created.returnNumber}" processed and stock updated.`);
      onSaved(created);
      onClose();
    } catch (err: unknown) {
      const errObj = err as { message?: string; data?: { message?: string } };
      const msg =
        errObj?.data?.message ||
        errObj?.message ||
        'Failed to process sales return. Please check item quantities.';
      setFormError(msg);
      toastError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all duration-200 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70 shrink-0">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-100/80 text-indigo-600">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Process Customer Sales Return</h2>
              <p className="text-xs text-slate-500">
                Inward stock refund and restock / scrap disposition
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {formError && (
            <div className="p-3.5 bg-rose-50 border border-rose-200/90 rounded-xl flex items-start gap-3 text-rose-800 text-xs">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{formError}</div>
            </div>
          )}

          {/* Sale Invoice Selection */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-700">
              Select Sale Invoice <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={selectedSaleId ?? ''}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedSaleId(val ? Number(val) : null);
              }}
              disabled={isLoadingSales}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition cursor-pointer"
            >
              <option value="">-- Choose Sale Invoice to Return --</option>
              {salesList.map((sale) => (
                <option key={sale.id} value={sale.id}>
                  {sale.invoiceNumber} • {sale.customerName || 'Walk-in Customer'} • {sale.saleDate} (Total: {formatCurrency(sale.grandTotal)})
                </option>
              ))}
            </select>
            <span className="text-[11px] text-slate-400 block">
              Only confirmed sales are eligible for return processing.
            </span>
          </div>

          {/* Return Number and Return Date row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Return Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={60}
                value={returnNumber}
                onChange={(e) => setReturnNumber(e.target.value)}
                placeholder="SR-260101-001"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Return Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition cursor-pointer"
              />
            </div>
          </div>

          {/* Reason */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-700">
              Reason for Return <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={255}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Defective hardware, Customer change of mind, Packaging damaged..."
              className="w-full px-3.5 py-2 text-sm bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition"
            />
          </div>

          {/* Line items section */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Items to Return
              </span>
              {selectedSale && (
                <span className="text-xs text-slate-500">
                  Customer: <strong>{selectedSale.customerName || 'Walk-in'}</strong>
                </span>
              )}
            </div>

            {isLoadingSaleDetails ? (
              <div className="p-8 text-center text-slate-400 text-sm">
                <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                Loading items from sale invoice...
              </div>
            ) : items.length === 0 ? (
              <div className="p-6 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
                Select a sale invoice above to choose which products to return.
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
                {items.map((item, idx) => (
                  <div
                    key={item.productId}
                    className={`p-3.5 text-xs transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      item.selected ? 'bg-white' : 'bg-slate-50/80 opacity-60'
                    }`}
                  >
                    {/* Item checkbox & name */}
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <input
                        type="checkbox"
                        checked={item.selected}
                        onChange={() => handleToggleItem(idx)}
                        className="mt-1 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      />
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900 block truncate">
                          {item.productName}
                        </span>
                        <div className="flex items-center gap-2 text-slate-500 text-[11px] mt-0.5">
                          <span className="font-mono">{item.sku}</span>
                          <span>•</span>
                          <span>Price: {formatCurrency(item.unitPrice)}</span>
                          <span>•</span>
                          <span>Sold: {item.originalQty}</span>
                        </div>
                      </div>
                    </div>

                    {/* Quantity & Action controls */}
                    {item.selected && (
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="flex items-center gap-1.5">
                          <label className="text-[11px] font-semibold text-slate-500">Qty:</label>
                          <input
                            type="number"
                            min="0.001"
                            max={item.originalQty}
                            step="any"
                            value={item.quantity}
                            onChange={(e) => handleQuantityChange(idx, parseFloat(e.target.value) || 0)}
                            className="w-20 px-2 py-1 text-xs border border-slate-200 rounded-lg text-slate-900 text-right focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                        </div>

                        <div className="flex items-center gap-1.5">
                          <label className="text-[11px] font-semibold text-slate-500">Action:</label>
                          <select
                            value={item.action}
                            onChange={(e) => handleActionChange(idx, e.target.value as ReturnItemAction)}
                            className="px-2 py-1 text-xs border border-slate-200 rounded-lg text-slate-800 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                          >
                            <option value="RESTOCK">Restock (Inventory +)</option>
                            <option value="SCRAP">Scrap (Damaged)</option>
                            <option value="REPAIR">Repair</option>
                          </select>
                        </div>

                        <div className="text-right min-w-[70px]">
                          <span className="font-bold text-slate-900 block">
                            {formatCurrency(item.quantity * item.unitPrice)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Refund summary banner */}
          {items.some((it) => it.selected) && (
            <div className="p-4 bg-indigo-50/70 border border-indigo-100 rounded-xl flex items-center justify-between text-indigo-900">
              <div className="text-xs">
                <span className="font-bold block">Estimated Customer Refund Amount</span>
                <span className="text-[11px] text-indigo-600">
                  {items.filter((it) => it.selected).length} line items selected
                </span>
              </div>
              <div className="text-xl font-bold text-indigo-700">
                {formatCurrency(estimatedRefund)}
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !selectedSaleId || items.filter((it) => it.selected).length === 0}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm hover:shadow transition disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm Customer Return</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateSalesReturnModal;
