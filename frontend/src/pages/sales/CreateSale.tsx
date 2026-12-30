import React, { useEffect, useState, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Search,
  Barcode,
  Plus,
  Minus,
  Trash2,
  DollarSign,
  User,
  CheckCircle2,
  Printer,
  RotateCcw,
  Receipt,
  CreditCard,
  AlertTriangle,
  Package,
  Sparkles,
  Eye,
  FileText,
} from 'lucide-react';
import saleService from '../../services/saleService';
import productService from '../../services/productService';
import type {
  CustomerOption,
  Product,
  SaleRequest,
  SaleItemRequest,
  SaleResponse,
  PaymentStatus,
  PaymentMethod,
} from '../../types';
import FormField from '../../components/common/FormField';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate } from '../../utils';

interface SaleFormItem extends SaleItemRequest {
  tempId: string;
  productName: string;
  productSku: string;
  barcode?: string;
  unitShortName?: string;
  availableStock: number;
}

export const CreateSale: React.FC = () => {
  const { success, error: toastError } = useToast();

  // Input Refs for keyboard shortcuts
  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const paidAmountInputRef = useRef<HTMLInputElement>(null);

  // Metadata State
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoadingMetadata, setIsLoadingMetadata] = useState<boolean>(true);

  // Form State
  const generateInvoiceNumber = () => {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `INV-POS-${today}-${rand}`;
  };

  const [invoiceNumber, setInvoiceNumber] = useState<string>(generateInvoiceNumber);
  const [customerId, setCustomerId] = useState<number | ''>('');
  const [saleDate, setSaleDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState<string>('');

  // Cart / Line Items
  const [items, setItems] = useState<SaleFormItem[]>([]);

  // Fast Product Search & Barcode Scanner input
  const [barcodeQuery, setBarcodeQuery] = useState<string>('');
  const [productSearch, setProductSearch] = useState<string>('');
  const [isSearchingBarcode, setIsSearchingBarcode] = useState<boolean>(false);
  const [isSearchingProduct, setIsSearchingProduct] = useState<boolean>(false);

  // Payment Options
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('PAID');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [paidAmount, setPaidAmount] = useState<string>('');

  // Submitting State
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Post-Sale Modal Receipt Dialog
  const [completedSale, setCompletedSale] = useState<SaleResponse | null>(null);

  // Load initial active customers & product inventory
  const loadInitialData = async () => {
    try {
      const [custData, prodData] = await Promise.all([
        saleService.getCustomers(),
        productService.getProducts({ size: 100, active: true }),
      ]);
      setCustomers(custData);
      setProducts(prodData.content);

      if (custData.length > 0 && customerId === '') {
        setCustomerId(custData[0].id);
      }
    } catch (err) {
      console.error('Failed to load POS metadata', err);
      toastError('Failed to load customers or inventory data.');
    } finally {
      setIsLoadingMetadata(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // Keyboard Navigation: Auto-focus barcode on mount
  useEffect(() => {
    if (!isLoadingMetadata) {
      barcodeInputRef.current?.focus();
    }
  }, [isLoadingMetadata]);

  // Global Keyboard Shortcuts (F2: Barcode, F3: Search, F4: Payment, Esc: Clear)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        barcodeInputRef.current?.focus();
      } else if (e.key === 'F3') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'F4') {
        e.preventDefault();
        paidAmountInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Debounced product search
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
    }, 250);

    return () => clearTimeout(delayDebounce);
  }, [productSearch]);

  // Add Product by Instance
  const handleAddProduct = (product: Product) => {
    if (product.currentStock <= 0) {
      toastError(`Product "${product.name}" is currently OUT OF STOCK!`);
      return;
    }

    const existingIndex = items.findIndex((i) => i.productId === product.id);
    if (existingIndex > -1) {
      const existing = items[existingIndex];
      const newQty = existing.quantity + 1;
      if (newQty > product.currentStock) {
        toastError(
          `Requested quantity (${newQty}) exceeds available stock (${product.currentStock}) for ${product.name}.`
        );
      }
      setItems((prev) =>
        prev.map((item, idx) =>
          idx === existingIndex ? { ...item, quantity: newQty } : item
        )
      );
      return;
    }

    const newItem: SaleFormItem = {
      tempId: Math.random().toString(36).substring(2, 9),
      productId: product.id,
      productName: product.name,
      productSku: product.sku,
      barcode: product.barcode,
      unitShortName: product.unitShortName,
      availableStock: product.currentStock,
      quantity: 1,
      sellingPrice: product.sellingPrice || 0,
      discount: 0,
      taxPercentage: product.taxPercentage || 0,
    };
    setItems((prev) => [newItem, ...prev]);
  };

  // Barcode Instant Scan Handler (on Enter or submit)
  const handleBarcodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = barcodeQuery.trim();
    if (!query) return;

    // Check if barcode or SKU exists in loaded products first
    const matched = products.find(
      (p) =>
        p.barcode?.toLowerCase() === query.toLowerCase() ||
        p.sku?.toLowerCase() === query.toLowerCase()
    );

    if (matched) {
      handleAddProduct(matched);
      setBarcodeQuery('');
      return;
    }

    // Try backend barcode lookup
    setIsSearchingBarcode(true);
    try {
      const prod = await productService.getProductByBarcode(query);
      if (prod) {
        handleAddProduct(prod);
        setBarcodeQuery('');
      } else {
        toastError(`No product found matching barcode "${query}".`);
      }
    } catch {
      // Try SKU lookup fallback
      try {
        const prodBySku = await productService.getProductBySku(query);
        if (prodBySku) {
          handleAddProduct(prodBySku);
          setBarcodeQuery('');
        } else {
          toastError(`No product found for barcode/SKU: ${query}`);
        }
      } catch {
        toastError(`Barcode / SKU "${query}" not recognized in system.`);
      }
    } finally {
      setIsSearchingBarcode(false);
      barcodeInputRef.current?.focus();
    }
  };

  // Update item field
  const handleUpdateItem = (
    tempId: string,
    field: keyof SaleItemRequest,
    val: number
  ) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.tempId !== tempId) return item;
        const updatedVal = isNaN(val) ? 0 : val;
        if (field === 'quantity') {
          if (updatedVal > item.availableStock) {
            toastError(
              `Warning: Quantity (${updatedVal}) exceeds available stock (${item.availableStock})!`
            );
          }
        }
        return { ...item, [field]: updatedVal };
      })
    );
  };

  const handleAdjustQuantity = (tempId: string, delta: number) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.tempId !== tempId) return item;
        const newQty = Math.max(1, item.quantity + delta);
        if (newQty > item.availableStock) {
          toastError(
            `Quantity (${newQty}) exceeds available warehouse stock (${item.availableStock})!`
          );
        }
        return { ...item, quantity: newQty };
      })
    );
  };

  const handleRemoveItem = (tempId: string) => {
    setItems((prev) => prev.filter((item) => item.tempId !== tempId));
  };

  // Live Calculations (Instant POS Feedback)
  const calculationSummary = useMemo(() => {
    let subtotal = 0;
    let totalDiscount = 0;
    let totalTax = 0;
    let totalQuantity = 0;

    items.forEach((item) => {
      const lineNet = item.quantity * item.sellingPrice;
      const lineDisc = item.discount || 0;
      const taxable = Math.max(0, lineNet - lineDisc);
      const lineTax = (taxable * (item.taxPercentage || 0)) / 100;

      subtotal += lineNet;
      totalDiscount += lineDisc;
      totalTax += lineTax;
      totalQuantity += item.quantity;
    });

    const grandTotal = Math.max(0, subtotal - totalDiscount + totalTax);
    return {
      subtotal,
      totalDiscount,
      totalTax,
      grandTotal,
      totalQuantity,
    };
  }, [items]);

  // Automatically update paid amount based on payment status changes
  useEffect(() => {
    if (paymentStatus === 'PAID') {
      setPaidAmount(calculationSummary.grandTotal.toFixed(2));
    } else if (paymentStatus === 'CREDIT' || paymentStatus === 'PENDING') {
      setPaidAmount('0.00');
    }
  }, [paymentStatus, calculationSummary.grandTotal]);

  // Selected Customer details
  const selectedCustomerObj = useMemo(
    () => customers.find((c) => c.id === Number(customerId)),
    [customers, customerId]
  );

  // Quick Tender helpers
  const handleQuickTender = (amt: number) => {
    setPaidAmount(amt.toFixed(2));
  };

  // Balance calculation (Change or Remaining Due)
  const numericPaid = parseFloat(paidAmount) || 0;
  const balanceDue = Math.max(0, calculationSummary.grandTotal - numericPaid);
  const changeToReturn = Math.max(0, numericPaid - calculationSummary.grandTotal);

  // Form Validation & Submission
  const handleSubmitSale = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!invoiceNumber.trim()) {
      toastError('Please specify an invoice number.');
      return;
    }
    if (!customerId) {
      toastError('Please select a customer for this invoice.');
      return;
    }
    if (items.length === 0) {
      toastError('Please scan or add at least one item to the cart.');
      return;
    }

    // Validate quantities and pricing
    for (const it of items) {
      if (it.quantity <= 0) {
        toastError(`Quantity for "${it.productName}" must be greater than zero.`);
        return;
      }
      if (it.quantity > it.availableStock) {
        toastError(
          `Cannot sell ${it.quantity} units of "${it.productName}". Only ${it.availableStock} in stock!`
        );
        return;
      }
      if (it.sellingPrice < 0) {
        toastError(`Selling price for "${it.productName}" cannot be negative.`);
        return;
      }
    }

    if (numericPaid < 0) {
      toastError('Paid amount cannot be negative.');
      return;
    }

    if (paymentStatus === 'PAID' && numericPaid < calculationSummary.grandTotal - 0.01) {
      toastError('Full payment status requires paid amount to equal or exceed grand total.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: SaleRequest = {
        invoiceNumber: invoiceNumber.trim(),
        customerId: Number(customerId),
        saleDate,
        items: items.map((i) => ({
          productId: i.productId,
          quantity: Number(i.quantity),
          sellingPrice: Number(i.sellingPrice),
          discount: Number(i.discount),
          taxPercentage: Number(i.taxPercentage),
        })),
        paymentStatus,
        paymentMethod: numericPaid > 0 ? paymentMethod : null,
        paidAmount: Math.min(numericPaid, calculationSummary.grandTotal),
        notes: notes.trim() || undefined,
      };

      const created = await saleService.createSale(payload);
      success(`Sale completed successfully! Invoice #${created.invoiceNumber}`);

      // Save completed sale to display modal receipt
      setCompletedSale(created);

      // Refresh stock in local state
      await loadInitialData();
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        'Failed to process sale. Check available stock and try again.';
      toastError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset / Clear POS for new sale
  const handleStartNewSale = () => {
    setCompletedSale(null);
    setItems([]);
    setInvoiceNumber(generateInvoiceNumber());
    setNotes('');
    setProductSearch('');
    setBarcodeQuery('');
    setPaymentStatus('PAID');
    barcodeInputRef.current?.focus();
  };

  if (isLoadingMetadata) {
    return (
      <div className="py-20">
        <LoadingSpinner message="Initializing POS Terminal & Loading Inventory..." />
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-[1600px] mx-auto">
      {/* Top POS Header */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/sales"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition"
            title="Back to Sales List"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xl text-slate-900 tracking-tight flex items-center gap-2">
                <Receipt className="w-5 h-5 text-indigo-600" />
                POS Billing Terminal
              </span>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                LIVE
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400 font-mono mt-0.5">
              <span>Invoice #{invoiceNumber}</span>
              <span>•</span>
              <input
                type="date"
                value={saleDate}
                onChange={(e) => setSaleDate(e.target.value)}
                className="bg-transparent text-slate-600 font-medium border border-slate-200 rounded px-1.5 py-0.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Customer Quick Selector */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
            <User className="w-4 h-4 text-slate-400" />
            <select
              value={customerId}
              onChange={(e) => setCustomerId(Number(e.target.value))}
              className="bg-transparent text-sm font-semibold text-slate-800 focus:outline-none cursor-pointer"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.phone ? `(${c.phone})` : ''}
                </option>
              ))}
            </select>
          </div>

          {selectedCustomerObj && selectedCustomerObj.currentBalance !== undefined && (
            <div className="text-xs px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 font-medium">
              Due: {formatCurrency(selectedCustomerObj.currentBalance)}
            </div>
          )}

          <button
            type="button"
            onClick={handleStartNewSale}
            className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition"
            title="Reset Terminal (Clear Cart)"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Two-Column POS Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column (8 Cols): Barcode Scanner, Search & Cart Table */}
        <div className="lg:col-span-8 space-y-4">
          {/* Top Bar: Barcode Fast Scan & Product Lookup */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Barcode Scanner Input */}
              <form onSubmit={handleBarcodeSubmit} className="relative">
                <Barcode className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={barcodeInputRef}
                  type="text"
                  value={barcodeQuery}
                  onChange={(e) => setBarcodeQuery(e.target.value)}
                  placeholder="Scan barcode or press Enter (F2)..."
                  className="w-full pl-10 pr-20 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                />
                <button
                  type="submit"
                  disabled={isSearchingBarcode}
                  className="absolute right-2 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 transition"
                >
                  {isSearchingBarcode ? 'Scanning...' : 'Scan'}
                </button>
              </form>

              {/* Product Keyword Search */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search product name or SKU (F3)..."
                  className="w-full pl-10 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                />
                {isSearchingProduct && (
                  <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
              </div>
            </div>

            {/* Quick Click Item Chips for high-volume items */}
            <div className="flex gap-2 overflow-x-auto py-1 scrollbar-thin">
              {products.slice(0, 10).map((prod) => {
                const isOutOfStock = prod.currentStock <= 0;
                return (
                  <button
                    type="button"
                    key={prod.id}
                    onClick={() => handleAddProduct(prod)}
                    disabled={isOutOfStock}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs whitespace-nowrap transition ${
                      isOutOfStock
                        ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60'
                        : 'bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 text-slate-700 border-slate-200'
                    }`}
                  >
                    <Plus className="w-3 h-3 text-indigo-600" />
                    <span className="font-semibold">{prod.name}</span>
                    <span className="text-slate-400 font-mono">
                      {formatCurrency(prod.sellingPrice)}
                    </span>
                    <span
                      className={`text-[10px] px-1 py-0.2 rounded font-bold ${
                        isOutOfStock
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {prod.currentStock} {prod.unitShortName || ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cart Items Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <span className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <Package className="w-4 h-4 text-indigo-600" />
                Cart Items ({items.length}) • Total Units: {calculationSummary.totalQuantity}
              </span>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={() => setItems([])}
                  className="text-xs text-rose-600 hover:text-rose-700 font-medium transition"
                >
                  Clear All
                </button>
              )}
            </div>

            {items.length === 0 ? (
              <div className="p-16 text-center text-slate-400 space-y-2">
                <Receipt className="w-12 h-12 stroke-1 mx-auto text-slate-300" />
                <p className="text-sm font-medium text-slate-600">Cart is currently empty</p>
                <p className="text-xs text-slate-400">
                  Scan barcode, search by product name, or click the quick pills above to begin billing.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                      <th className="py-3 px-4">Item & Available Stock</th>
                      <th className="py-3 px-3 w-36 text-center">Qty</th>
                      <th className="py-3 px-3 w-28">Price (₹)</th>
                      <th className="py-3 px-3 w-24">Disc (₹)</th>
                      <th className="py-3 px-3 w-20">Tax %</th>
                      <th className="py-3 px-3 text-right">Line Total</th>
                      <th className="py-3 px-3 text-center w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((item) => {
                      const net = item.quantity * item.sellingPrice;
                      const disc = item.discount || 0;
                      const taxable = Math.max(0, net - disc);
                      const tax = (taxable * (item.taxPercentage || 0)) / 100;
                      const lineTotal = taxable + tax;
                      const isOverStock = item.quantity > item.availableStock;

                      return (
                        <tr key={item.tempId} className="hover:bg-slate-50/70 transition">
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900">{item.productName}</div>
                            <div className="text-[11px] text-slate-400 font-mono flex items-center gap-2 mt-0.5">
                              <span>SKU: {item.productSku}</span>
                              <span>•</span>
                              <span
                                className={`font-semibold ${
                                  isOverStock ? 'text-rose-600' : 'text-slate-600'
                                }`}
                              >
                                Stock: {item.availableStock} {item.unitShortName || ''}
                              </span>
                              {isOverStock && (
                                <span className="inline-flex items-center text-rose-600 text-[10px] font-bold">
                                  <AlertTriangle className="w-3 h-3 mr-0.5" /> Exceeds Stock
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Quantity Controls */}
                          <td className="py-3 px-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleAdjustQuantity(item.tempId, -1)}
                                className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <input
                                type="number"
                                min="0.01"
                                step="any"
                                value={item.quantity}
                                onChange={(e) =>
                                  handleUpdateItem(
                                    item.tempId,
                                    'quantity',
                                    parseFloat(e.target.value)
                                  )
                                }
                                className={`w-14 text-center py-1 bg-slate-50 border rounded-lg text-xs font-bold focus:outline-none focus:ring-1 focus:ring-indigo-500 ${
                                  isOverStock
                                    ? 'border-rose-400 text-rose-700 bg-rose-50'
                                    : 'border-slate-200 text-slate-800'
                                }`}
                              />
                              <button
                                type="button"
                                onClick={() => handleAdjustQuantity(item.tempId, 1)}
                                className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </td>

                          {/* Price */}
                          <td className="py-3 px-3">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.sellingPrice}
                              onChange={(e) =>
                                handleUpdateItem(
                                  item.tempId,
                                  'sellingPrice',
                                  parseFloat(e.target.value)
                                )
                              }
                              className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            />
                          </td>

                          {/* Discount */}
                          <td className="py-3 px-3">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.discount}
                              onChange={(e) =>
                                handleUpdateItem(
                                  item.tempId,
                                  'discount',
                                  parseFloat(e.target.value)
                                )
                              }
                              className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            />
                          </td>

                          {/* Tax % */}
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

                          {/* Total */}
                          <td className="py-3 px-3 text-right font-extrabold text-slate-900 text-sm">
                            {formatCurrency(lineTotal)}
                          </td>

                          {/* Action */}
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
        </div>

        {/* Right Column (4 Cols): Settlement & Payment Card */}
        <div className="lg:col-span-4 space-y-4">
          <form onSubmit={handleSubmitSale} className="space-y-4">
            {/* Live Invoice Summary Panel */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="font-bold text-slate-800 text-sm">Summary Breakdown</span>
                <span className="text-xs text-slate-400 font-mono">
                  {items.length} items
                </span>
              </div>

              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="font-semibold text-slate-800">
                    {formatCurrency(calculationSummary.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Discount:</span>
                  <span className="font-semibold text-emerald-600">
                    - {formatCurrency(calculationSummary.totalDiscount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>GST / Tax:</span>
                  <span className="font-semibold text-slate-800">
                    + {formatCurrency(calculationSummary.totalTax)}
                  </span>
                </div>
              </div>

              {/* Big Grand Total Callout */}
              <div className="p-4 rounded-xl bg-indigo-50/80 border border-indigo-100 flex flex-col items-center justify-center">
                <span className="text-xs font-semibold text-indigo-700 uppercase tracking-wider">
                  Total Payable
                </span>
                <span className="text-3xl font-black text-indigo-900 mt-0.5">
                  {formatCurrency(calculationSummary.grandTotal)}
                </span>
              </div>
            </div>

            {/* Payment & Settlement Panel */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
              <span className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                Payment & Tender
              </span>

              {/* Payment Status Dropdown */}
              <FormField label="Payment Status" required id="paymentStatus">
                <select
                  id="paymentStatus"
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                >
                  <option value="PAID">Full Payment (PAID)</option>
                  <option value="PARTIAL">Partial Payment (PARTIAL)</option>
                  <option value="CREDIT">Customer Credit (CREDIT)</option>
                  <option value="PENDING">Pending Settlement (PENDING)</option>
                </select>
              </FormField>

              {/* Payment Method Selector */}
              <FormField label="Payment Method" id="paymentMethod">
                <div className="grid grid-cols-2 gap-2">
                  {(['CASH', 'UPI', 'CARD', 'BANK_TRANSFER'] as PaymentMethod[]).map((m) => (
                    <button
                      type="button"
                      key={m}
                      onClick={() => setPaymentMethod(m)}
                      disabled={paymentStatus === 'CREDIT' || paymentStatus === 'PENDING'}
                      className={`py-2 px-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                        paymentMethod === m
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {m === 'CASH' && <DollarSign className="w-3.5 h-3.5" />}
                      {m === 'UPI' && <Sparkles className="w-3.5 h-3.5" />}
                      {m === 'CARD' && <CreditCard className="w-3.5 h-3.5" />}
                      {m === 'BANK_TRANSFER' && <Receipt className="w-3.5 h-3.5" />}
                      <span>{m.replace('_', ' ')}</span>
                    </button>
                  ))}
                </div>
              </FormField>

              {/* Quick Cash Tender Pills */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  Quick Tender
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleQuickTender(calculationSummary.grandTotal)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700"
                  >
                    Exact
                  </button>
                  {[100, 200, 500, 1000, 2000].map((amt) => (
                    <button
                      type="button"
                      key={amt}
                      onClick={() => handleQuickTender(amt)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700"
                    >
                      ₹{amt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Paid Amount Field */}
              <FormField label="Amount Received (₹)" required id="paidAmount">
                <input
                  ref={paidAmountInputRef}
                  id="paidAmount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-base font-extrabold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                />
              </FormField>

              {/* Live Balance / Change Display */}
              <div className="pt-2 border-t border-slate-100 text-xs space-y-1">
                {changeToReturn > 0 ? (
                  <div className="flex justify-between items-center text-emerald-700 font-bold p-2 bg-emerald-50 rounded-lg border border-emerald-200">
                    <span>Change Due to Return:</span>
                    <span className="text-sm">{formatCurrency(changeToReturn)}</span>
                  </div>
                ) : balanceDue > 0 ? (
                  <div className="flex justify-between items-center text-rose-700 font-bold p-2 bg-rose-50 rounded-lg border border-rose-200">
                    <span>Outstanding Due Balance:</span>
                    <span className="text-sm">{formatCurrency(balanceDue)}</span>
                  </div>
                ) : (
                  <div className="flex justify-between items-center text-slate-500 py-1 font-medium">
                    <span>Settlement Status:</span>
                    <span className="text-emerald-600 font-semibold">Exact Settle</span>
                  </div>
                )}
              </div>

              {/* Big Checkout Button */}
              <button
                type="submit"
                disabled={isSubmitting || items.length === 0}
                className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm shadow-md hover:shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <CheckCircle2 className="w-5 h-5" />
                )}
                <span>Complete Sale (F9 / Submit)</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Post-Sale Invoice Success Modal */}
      {completedSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-5">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">Sale Completed!</h2>
              <p className="text-xs text-slate-500">
                Invoice <strong className="font-mono text-slate-800">#{completedSale.invoiceNumber}</strong> generated and inventory updated in real-time.
              </p>
            </div>

            {/* Receipt Summary Box */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2 font-mono">
              <div className="flex justify-between">
                <span className="text-slate-500">Date:</span>
                <span className="text-slate-800">{formatDate(completedSale.saleDate)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Customer:</span>
                <span className="font-bold text-slate-800">{completedSale.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Items:</span>
                <span className="text-slate-800">{completedSale.items.length} items</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Grand Total:</span>
                <span className="font-bold text-indigo-700">
                  {formatCurrency(completedSale.grandTotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Amount Paid:</span>
                <span className="font-bold text-emerald-600">
                  {formatCurrency(completedSale.paidAmount)}
                </span>
              </div>
              {completedSale.dueAmount > 0 && (
                <div className="flex justify-between text-rose-600">
                  <span>Balance Due:</span>
                  <span className="font-bold">{formatCurrency(completedSale.dueAmount)}</span>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition"
              >
                <Printer className="w-4 h-4" />
                Print Bill
              </button>

              <div className="flex items-center gap-2">
                <Link
                  to={`/sales/${completedSale.id}/invoice`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Tax Invoice
                </Link>

                <Link
                  to={`/sales/${completedSale.id}`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Details
                </Link>

                <button
                  type="button"
                  onClick={handleStartNewSale}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Next Sale
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CreateSale;
