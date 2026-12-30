import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Search,
  CheckCircle2,
  Receipt,
  FileText,
  DollarSign,
  Package,
} from 'lucide-react';
import purchaseService from '../../services/purchaseService';
import productService from '../../services/productService';
import type {
  SupplierOption,
  Product,
  PurchaseRequest,
  PurchaseItemRequest,
  PaymentStatus,
  PaymentMethod,
} from '../../types';
import FormField from '../../components/common/FormField';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils';

interface PurchaseFormItem extends PurchaseItemRequest {
  tempId: string;
  productName: string;
  productSku: string;
  unitShortName?: string;
  currentStock?: number;
}

export const CreatePurchase: React.FC = () => {
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();

  // Reference Metadata
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoadingMetadata, setIsLoadingMetadata] = useState<boolean>(true);

  // Form State
  const [invoiceNumber, setInvoiceNumber] = useState<string>(() => {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `INV-PUR-${today}-${rand}`;
  });
  const [supplierId, setSupplierId] = useState<number | ''>('');
  const [purchaseDate, setPurchaseDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState<string>('');

  // Items in Purchase
  const [items, setItems] = useState<PurchaseFormItem[]>([]);

  // Product Search / Selector state
  const [productSearch, setProductSearch] = useState<string>('');
  const [isSearchingProduct, setIsSearchingProduct] = useState<boolean>(false);

  // Payment Options
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('PAID');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [paidAmount, setPaidAmount] = useState<string>('');

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Load active suppliers & initial products catalog
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [supData, prodData] = await Promise.all([
          purchaseService.getSuppliers(),
          productService.getProducts({ size: 100, active: true }),
        ]);
        setSuppliers(supData);
        setProducts(prodData.content);
        if (supData.length > 0) {
          setSupplierId(supData[0].id);
        }
      } catch (err) {
        console.error('Failed to load purchase metadata', err);
        toastError('Failed to load suppliers or products list.');
      } finally {
        setIsLoadingMetadata(false);
      }
    };
    loadInitialData();
  }, [toastError]);

  // Handle dynamic product search
  useEffect(() => {
    if (!productSearch.trim()) return;
    const delayDebounce = setTimeout(async () => {
      setIsSearchingProduct(true);
      try {
        const result = await productService.getProducts({
          search: productSearch.trim(),
          active: true,
          size: 20,
        });
        setProducts(result.content);
      } catch (err) {
        console.error('Failed to search products', err);
      } finally {
        setIsSearchingProduct(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [productSearch]);

  // Add product to purchase table
  const handleAddProduct = (product: Product) => {
    // If product already added, just bump quantity
    const existingIndex = items.findIndex((i) => i.productId === product.id);
    if (existingIndex > -1) {
      setItems((prev) =>
        prev.map((item, idx) =>
          idx === existingIndex ? { ...item, quantity: item.quantity + 1 } : item
        )
      );
      return;
    }

    const newItem: PurchaseFormItem = {
      tempId: Math.random().toString(36).substring(2, 9),
      productId: product.id,
      productName: product.name,
      productSku: product.sku,
      unitShortName: product.unitShortName,
      currentStock: product.currentStock,
      quantity: 1,
      purchasePrice: product.purchasePrice || 0,
      discount: 0,
      taxPercentage: product.taxPercentage || 0,
    };
    setItems((prev) => [...prev, newItem]);
  };

  // Update item field
  const handleUpdateItem = (
    tempId: string,
    field: keyof PurchaseItemRequest,
    val: number
  ) => {
    setItems((prev) =>
      prev.map((item) =>
        item.tempId === tempId ? { ...item, [field]: isNaN(val) ? 0 : val } : item
      )
    );
  };

  // Remove item
  const handleRemoveItem = (tempId: string) => {
    setItems((prev) => prev.filter((item) => item.tempId !== tempId));
  };

  // Live Calculations (for instant UI feedback, backend remains authoritative)
  const calculationSummary = useMemo(() => {
    let subtotal = 0;
    let totalDiscount = 0;
    let totalTax = 0;

    items.forEach((item) => {
      const lineNet = item.quantity * item.purchasePrice;
      const lineDisc = item.discount || 0;
      const taxable = Math.max(0, lineNet - lineDisc);
      const lineTax = (taxable * (item.taxPercentage || 0)) / 100;

      subtotal += lineNet;
      totalDiscount += lineDisc;
      totalTax += lineTax;
    });

    const grandTotal = Math.max(0, subtotal - totalDiscount + totalTax);
    return {
      subtotal,
      totalDiscount,
      totalTax,
      grandTotal,
    };
  }, [items]);

  // Update paid amount automatically based on payment status changes
  useEffect(() => {
    if (paymentStatus === 'PAID') {
      setPaidAmount(calculationSummary.grandTotal.toFixed(2));
    } else if (paymentStatus === 'CREDIT' || paymentStatus === 'PENDING') {
      setPaidAmount('0.00');
    }
  }, [paymentStatus, calculationSummary.grandTotal]);

  // Form Validation & Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!invoiceNumber.trim()) {
      toastError('Please enter a purchase invoice number.');
      return;
    }
    if (!supplierId) {
      toastError('Please select a supplier.');
      return;
    }
    if (items.length === 0) {
      toastError('Please add at least one product to the purchase invoice.');
      return;
    }

    // Validate quantities and prices
    for (const it of items) {
      if (it.quantity <= 0) {
        toastError(`Quantity for "${it.productName}" must be greater than zero.`);
        return;
      }
      if (it.purchasePrice < 0) {
        toastError(`Purchase price for "${it.productName}" cannot be negative.`);
        return;
      }
      if (it.discount < 0) {
        toastError(`Discount for "${it.productName}" cannot be negative.`);
        return;
      }
    }

    const numericPaid = parseFloat(paidAmount) || 0;
    if (numericPaid < 0) {
      toastError('Paid amount cannot be negative.');
      return;
    }
    if (numericPaid > calculationSummary.grandTotal + 0.01) {
      toastError('Paid amount cannot exceed the grand total invoice amount.');
      return;
    }
    if (paymentStatus === 'PAID' && Math.abs(numericPaid - calculationSummary.grandTotal) > 0.01) {
      toastError('Full payment status requires paid amount to equal the grand total.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: PurchaseRequest = {
        invoiceNumber: invoiceNumber.trim(),
        supplierId: Number(supplierId),
        purchaseDate,
        items: items.map((i) => ({
          productId: i.productId,
          quantity: Number(i.quantity),
          purchasePrice: Number(i.purchasePrice),
          discount: Number(i.discount),
          taxPercentage: Number(i.taxPercentage),
        })),
        paymentStatus,
        paymentMethod: numericPaid > 0 ? paymentMethod : null,
        paidAmount: numericPaid,
        notes: notes.trim() || undefined,
      };

      const created = await purchaseService.createPurchase(payload);
      success(`Purchase invoice #${created.invoiceNumber} created and warehouse inventory updated!`);
      navigate(`/purchases/${created.id}`);
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        'Failed to create purchase invoice. Verify invoice number uniqueness.';
      toastError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingMetadata) {
    return (
      <div className="py-20">
        <LoadingSpinner message="Loading supplier records and product catalog..." />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/purchases"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition"
            title="Back to Purchase List"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">New Purchase Invoice</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Record incoming stock, vendor bills, and supplier payments.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/purchases"
            className="px-4 py-2 text-sm font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSubmitting || items.length === 0}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm hover:shadow transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            <span>Save Purchase</span>
          </button>
        </div>
      </div>

      {/* Grid: Invoice Meta Details */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100 text-slate-800 font-semibold text-sm">
          <Receipt className="w-4 h-4 text-indigo-600" />
          <span>Invoice Details</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <FormField label="Invoice Number" required id="invoiceNumber">
            <input
              id="invoiceNumber"
              type="text"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              placeholder="e.g. INV-PUR-2026-001"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            />
          </FormField>

          <FormField label="Supplier" required id="supplierId">
            <select
              id="supplierId"
              value={supplierId}
              onChange={(e) => setSupplierId(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition cursor-pointer"
            >
              <option value="">Select a Supplier</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} {s.companyName ? `(${s.companyName})` : ''} - {s.phone}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Purchase Date" required id="purchaseDate">
            <input
              id="purchaseDate"
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            />
          </FormField>
        </div>
      </div>

      {/* Main Section: Product Search & Line Items Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Items Table & Catalog Search */}
        <div className="lg:col-span-2 space-y-6">
          {/* Product Quick-Add Box */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Select & Add Catalog Products
              </span>
              {isSearchingProduct && (
                <span className="text-xs text-indigo-600 flex items-center gap-1">
                  <div className="w-3 h-3 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                  Searching...
                </span>
              )}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search catalog by product name, SKU, or barcode..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
              />
            </div>

            {/* Quick Picker List */}
            <div className="flex gap-2 overflow-x-auto py-1 scrollbar-thin">
              {products.slice(0, 8).map((prod) => (
                <button
                  type="button"
                  key={prod.id}
                  onClick={() => handleAddProduct(prod)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 text-xs text-slate-700 whitespace-nowrap transition"
                >
                  <Plus className="w-3 h-3 text-indigo-600" />
                  <span className="font-medium">{prod.name}</span>
                  <span className="text-slate-400 font-mono text-[10px]">({prod.sku})</span>
                </button>
              ))}
            </div>
          </div>

          {/* Items Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <span className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <Package className="w-4 h-4 text-indigo-600" />
                Purchase Line Items ({items.length})
              </span>
            </div>

            {items.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-sm">
                No items added to this purchase yet. Click any product above or search to add.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                      <th className="py-3 px-4">Product</th>
                      <th className="py-3 px-3 w-24">Qty</th>
                      <th className="py-3 px-3 w-28">Cost (₹)</th>
                      <th className="py-3 px-3 w-24">Disc (₹)</th>
                      <th className="py-3 px-3 w-24">Tax (%)</th>
                      <th className="py-3 px-3 text-right">Line Total</th>
                      <th className="py-3 px-3 text-center w-12"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((item) => {
                      const net = item.quantity * item.purchasePrice;
                      const disc = item.discount || 0;
                      const taxable = Math.max(0, net - disc);
                      const tax = (taxable * (item.taxPercentage || 0)) / 100;
                      const lineTotal = taxable + tax;

                      return (
                        <tr key={item.tempId} className="hover:bg-slate-50/60">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-800">{item.productName}</div>
                            <div className="text-[11px] text-slate-400 font-mono">
                              SKU: {item.productSku} • In Stock: {item.currentStock ?? 0}
                            </div>
                          </td>

                          <td className="py-3 px-3">
                            <input
                              type="number"
                              min="0.01"
                              step="any"
                              value={item.quantity}
                              onChange={(e) =>
                                handleUpdateItem(item.tempId, 'quantity', parseFloat(e.target.value))
                              }
                              className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            />
                          </td>

                          <td className="py-3 px-3">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.purchasePrice}
                              onChange={(e) =>
                                handleUpdateItem(
                                  item.tempId,
                                  'purchasePrice',
                                  parseFloat(e.target.value)
                                )
                              }
                              className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            />
                          </td>

                          <td className="py-3 px-3">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.discount}
                              onChange={(e) =>
                                handleUpdateItem(item.tempId, 'discount', parseFloat(e.target.value))
                              }
                              className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            />
                          </td>

                          <td className="py-3 px-3">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="0.01"
                              value={item.taxPercentage}
                              onChange={(e) =>
                                handleUpdateItem(
                                  item.tempId,
                                  'taxPercentage',
                                  parseFloat(e.target.value)
                                )
                              }
                              className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            />
                          </td>

                          <td className="py-3 px-3 text-right font-bold text-slate-800">
                            {formatCurrency(lineTotal)}
                          </td>

                          <td className="py-3 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(item.tempId)}
                              className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Notes */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
            <FormField label="Invoice Notes / Logistics Reference" id="notes">
              <textarea
                id="notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Inbound shipment carrier tracking, physical invoice memo..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition resize-none"
              />
            </FormField>
          </div>
        </div>

        {/* Right Column (1 Col): Live Invoice Summary & Settlement */}
        <div className="space-y-6">
          {/* Live Summary Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-600" />
              Live Invoice Summary
            </h2>
            <p className="text-xs text-slate-400">
              Computed in real time. Backend remains the authoritative validator.
            </p>

            <div className="space-y-2.5 pt-2 border-t border-slate-100 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal ({items.length} items)</span>
                <span className="font-semibold text-slate-800">
                  {formatCurrency(calculationSummary.subtotal)}
                </span>
              </div>

              <div className="flex justify-between text-slate-600">
                <span>Total Discount</span>
                <span className="font-semibold text-emerald-600">
                  - {formatCurrency(calculationSummary.totalDiscount)}
                </span>
              </div>

              <div className="flex justify-between text-slate-600">
                <span>Tax Amount (GST)</span>
                <span className="font-semibold text-slate-800">
                  + {formatCurrency(calculationSummary.totalTax)}
                </span>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-between items-baseline">
                <span className="text-base font-bold text-slate-900">Grand Total</span>
                <span className="text-xl font-extrabold text-indigo-600">
                  {formatCurrency(calculationSummary.grandTotal)}
                </span>
              </div>
            </div>
          </div>

          {/* Payment & Settlement Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-emerald-600" />
              Payment & Settlement
            </h2>

            <div className="space-y-4 text-sm">
              <FormField label="Payment Status" required id="paymentStatus">
                <select
                  id="paymentStatus"
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition cursor-pointer"
                >
                  <option value="PAID">Full Payment (PAID)</option>
                  <option value="PARTIAL">Partial Payment (PARTIAL)</option>
                  <option value="CREDIT">Supplier Credit (CREDIT)</option>
                  <option value="PENDING">Pending Settlement (PENDING)</option>
                </select>
              </FormField>

              <FormField label="Payment Method" id="paymentMethod">
                <select
                  id="paymentMethod"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  disabled={paymentStatus === 'CREDIT' || paymentStatus === 'PENDING'}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition cursor-pointer disabled:opacity-50"
                >
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI / Instant Pay</option>
                  <option value="BANK_TRANSFER">Bank Transfer / NEFT</option>
                  <option value="CARD">Credit / Debit Card</option>
                </select>
              </FormField>

              <FormField label="Paid Amount (₹)" required id="paidAmount">
                <input
                  id="paidAmount"
                  type="number"
                  step="0.01"
                  min="0"
                  max={calculationSummary.grandTotal}
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                />
              </FormField>

              <div className="pt-2 text-xs text-slate-500 flex justify-between items-center">
                <span>Calculated Due Balance:</span>
                <span className="font-bold text-rose-600 text-sm">
                  {formatCurrency(
                    Math.max(0, calculationSummary.grandTotal - (parseFloat(paidAmount) || 0))
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
};

export default CreatePurchase;
