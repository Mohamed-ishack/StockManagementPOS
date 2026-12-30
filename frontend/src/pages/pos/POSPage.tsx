import React, { useState, useEffect, useRef, useCallback } from 'react';
import type {
  Product,
  Category,
  CustomerOption,
  PaymentMethod,
  SaleRequest,
  SaleResponse,
  BusinessSettings,
} from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import productService from '../../services/productService';
import categoryService from '../../services/categoryService';
import saleService from '../../services/saleService';
import settingsService from '../../services/settingsService';

import POSHeader from './POSHeader';
import ProductSearch from './ProductSearch';
import CategoryFilter from './CategoryFilter';
import ProductGrid from './ProductGrid';
import Cart from './Cart';
import type { POSCartItem } from './CartItem';
import SaleSuccessModal from './SaleSuccessModal';
import ReceiptPreview from './ReceiptPreview';

export const POSPage: React.FC = () => {
  const { user } = useAuth();
  const { success, error: toastError, info: toastInfo } = useToast();

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Data State
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [businessSettings, setBusinessSettings] = useState<BusinessSettings | null>(null);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);

  // Cart State
  const [cartItems, setCartItems] = useState<POSCartItem[]>([]);
  const [discount, setDiscount] = useState<number>(0);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerOption | null>(null);

  // Payment State
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [cashReceived, setCashReceived] = useState<string>('');
  const [transactionReference, setTransactionReference] = useState<string>('');

  // Submission & Post-Sale State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedSale, setCompletedSale] = useState<SaleResponse | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showReceiptPreview, setShowReceiptPreview] = useState(false);

  // Load Categories & Business Settings on mount
  useEffect(() => {
    categoryService
      .getAllCategories()
      .then((data) => setCategories(data))
      .catch((err) => console.error('Failed to load categories', err));

    settingsService
      .getSettings()
      .then((data) => setBusinessSettings(data))
      .catch((err) => console.error('Failed to load business settings', err));
  }, []);

  // Fetch Products based on search query and category
  const fetchProducts = useCallback(async () => {
    setIsLoadingProducts(true);
    try {
      const response = await productService.getProducts({
        page: 0,
        size: 100,
        active: true,
        search: searchQuery.trim() || undefined,
        categoryId: selectedCategoryId || undefined,
        sort: 'name,asc',
      });
      setProducts(response.content || []);
    } catch (err: unknown) {
      console.error('Failed to load products', err);
      toastError('Could not load products. Please check network connection.');
    } finally {
      setIsLoadingProducts(false);
    }
  }, [searchQuery, selectedCategoryId, toastError]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchProducts]);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Focus Search: Ctrl+K or F2
      if ((e.ctrlKey && e.key === 'k') || e.key === 'F2') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }

      // Escape: Close preview modal or clear search
      if (e.key === 'Escape') {
        if (showReceiptPreview) {
          setShowReceiptPreview(false);
        } else if (searchQuery) {
          setSearchQuery('');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showReceiptPreview, searchQuery]);

  // Cart Helper: get quantity of a product currently in cart
  const getCartQuantity = useCallback(
    (productId: number): number => {
      const existing = cartItems.find((item) => item.productId === productId);
      return existing ? existing.quantity : 0;
    },
    [cartItems]
  );

  // Add Product to Cart
  const handleAddToCart = useCallback(
    (product: Product) => {
      const availableStock = Number(product.currentStock ?? 0);
      if (availableStock <= 0) {
        toastInfo(`"${product.name}" is out of stock.`);
        return;
      }

      setCartItems((prevItems) => {
        const existingIndex = prevItems.findIndex(
          (item) => item.productId === product.id
        );

        if (existingIndex > -1) {
          const currentQty = prevItems[existingIndex].quantity;
          if (currentQty >= availableStock) {
            toastInfo(`Maximum available stock (${availableStock}) reached for "${product.name}".`);
            return prevItems;
          }

          const updated = [...prevItems];
          updated[existingIndex] = {
            ...updated[existingIndex],
            quantity: currentQty + 1,
          };
          return updated;
        }

        // Add new item
        const newItem: POSCartItem = {
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          barcode: product.barcode,
          unitShortName: product.unitShortName,
          sellingPrice: Number(product.sellingPrice),
          availableStock: availableStock,
          quantity: 1,
          discount: 0,
          taxPercentage: Number(product.taxPercentage ?? 0),
        };
        return [...prevItems, newItem];
      });
    },
    [toastInfo]
  );

  // Barcode quick scan handler
  const handleBarcodeSubmit = useCallback(
    async (code: string) => {
      if (!code.trim()) return;

      // First check local products
      const match = products.find(
        (p) =>
          p.barcode?.toLowerCase() === code.toLowerCase() ||
          p.sku.toLowerCase() === code.toLowerCase()
      );

      if (match) {
        handleAddToCart(match);
        setSearchQuery('');
        return;
      }

      // Try fetching by barcode from API
      try {
        const product = await productService.getProductByBarcode(code.trim());
        if (product) {
          handleAddToCart(product);
          setSearchQuery('');
        }
      } catch {
        toastError(`No product found with barcode/SKU: ${code}`);
      }
    },
    [products, handleAddToCart, toastError]
  );

  // Update Cart Quantity
  const handleUpdateQuantity = useCallback(
    (productId: number, quantity: number) => {
      setCartItems((prevItems) => {
        return prevItems.map((item) => {
          if (item.productId === productId) {
            const boundedQty = Math.max(1, Math.min(quantity, item.availableStock));
            return { ...item, quantity: boundedQty };
          }
          return item;
        });
      });
    },
    []
  );

  // Remove Item from Cart
  const handleRemoveItem = useCallback((productId: number) => {
    setCartItems((prevItems) =>
      prevItems.filter((item) => item.productId !== productId)
    );
  }, []);

  // Clear Cart
  const handleClearCart = useCallback(() => {
    if (cartItems.length === 0) return;
    setCartItems([]);
    setDiscount(0);
    setCashReceived('');
    setTransactionReference('');
  }, [cartItems.length]);

  // Reset Everything for New Sale
  const handleNewSale = useCallback(() => {
    setCartItems([]);
    setDiscount(0);
    setCashReceived('');
    setTransactionReference('');
    setSelectedCustomer(null);
    setPaymentMethod('CASH');
    setCompletedSale(null);
    setShowSuccessModal(false);
    setShowReceiptPreview(false);

    // Refresh products stock
    fetchProducts();

    // Auto-focus barcode/search input for next customer
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 100);
  }, [fetchProducts]);

  // Complete Sale Submission
  const handleSubmitSale = useCallback(async () => {
    if (cartItems.length === 0) {
      toastError('Cart is empty. Add products to proceed.');
      return;
    }

    const subtotal = cartItems.reduce(
      (sum, item) => sum + item.quantity * item.sellingPrice,
      0
    );
    const taxAmount = cartItems.reduce((sum, item) => {
      const lineNet = item.quantity * item.sellingPrice;
      const lineDisc = item.discount || 0;
      const taxable = Math.max(0, lineNet - lineDisc);
      return sum + (taxable * (item.taxPercentage || 0)) / 100;
    }, 0);
    const grandTotal = Math.round(Math.max(0, subtotal - discount + taxAmount) * 100) / 100;

    if (paymentMethod === 'CASH') {
      const numCash = Number(cashReceived) || 0;
      if (grandTotal > 0 && numCash < grandTotal) {
        toastError(
          `Insufficient cash tendered. Total is ₹${grandTotal.toFixed(2)}, received ₹${numCash.toFixed(2)}.`
        );
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const today = new Date().toISOString().split('T')[0];
      const payload: SaleRequest = {
        saleDate: today,
        customerId: selectedCustomer?.id || undefined,
        paymentStatus: 'PAID',
        paymentMethod: paymentMethod,
        paidAmount: grandTotal,
        notes: transactionReference
          ? `POS Ref: ${transactionReference.trim()}`
          : 'POS Retail Counter Sale',
        items: cartItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          sellingPrice: item.sellingPrice,
          discount: item.discount || 0,
          taxPercentage: item.taxPercentage || 0,
        })),
      };

      const result = await saleService.createSale(payload);
      setCompletedSale(result);
      setShowSuccessModal(true);
      success(`Sale completed successfully! Invoice #${result.invoiceNumber}`);

      // Optimistically deduct stock from current product state so UI is immediately accurate
      setProducts((prev) =>
        prev.map((p) => {
          const sold = cartItems.find((ci) => ci.productId === p.id);
          if (sold) {
            return {
              ...p,
              currentStock: Math.max(0, (p.currentStock ?? 0) - sold.quantity),
            };
          }
          return p;
        })
      );
    } catch (err: unknown) {
      console.error('Sale submission failed', err);
      const errObj = err as { message?: string; response?: { data?: { message?: string } } };
      const message =
        errObj?.message ||
        errObj?.response?.data?.message ||
        'Failed to complete sale. Please try again.';
      toastError(message);
    } finally {
      setIsSubmitting(false);
    }
  }, [
    cartItems,
    discount,
    paymentMethod,
    cashReceived,
    selectedCustomer,
    transactionReference,
    success,
    toastError,
  ]);

  return (
    <div className="flex flex-col h-screen bg-slate-100 overflow-hidden select-none">
      {/* 1. Top Header Bar */}
      <POSHeader
        selectedCustomer={selectedCustomer}
        onSelectCustomer={setSelectedCustomer}
        cashierName={
          [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
          user?.username ||
          'Cashier'
        }
        totalCartItems={cartItems.reduce((acc, it) => acc + it.quantity, 0)}
      />

      {/* 2. Main Workspace: Catalog Left (70%), Cart Right (30%) */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Product Search, Category Filter, Product Grid */}
        <div className="flex-1 flex flex-col p-4 sm:p-5 overflow-hidden">
          {/* Search & Categories Bar */}
          <div className="space-y-3 mb-4 flex-shrink-0">
            <div className="flex items-center gap-3">
              <ProductSearch
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                inputRef={searchInputRef}
                onBarcodeSubmit={handleBarcodeSubmit}
              />
            </div>

            <CategoryFilter
              categories={categories}
              selectedCategoryId={selectedCategoryId}
              onSelectCategory={setSelectedCategoryId}
            />
          </div>

          {/* Product Grid Area */}
          <div className="flex-1 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-200">
            <ProductGrid
              products={products}
              isLoading={isLoadingProducts}
              onAddToCart={handleAddToCart}
              getCartQuantity={getCartQuantity}
              onClearFilters={() => {
                setSearchQuery('');
                setSelectedCategoryId(null);
              }}
            />
          </div>
        </div>

        {/* Right: Cart & Payment Checkout Drawer */}
        <div className="w-80 sm:w-96 xl:w-[420px] flex-shrink-0 h-full shadow-lg z-10">
          <Cart
            items={cartItems}
            onUpdateQuantity={handleUpdateQuantity}
            onRemoveItem={handleRemoveItem}
            onClearCart={handleClearCart}
            discount={discount}
            onDiscountChange={setDiscount}
            paymentMethod={paymentMethod}
            onPaymentMethodChange={setPaymentMethod}
            cashReceived={cashReceived}
            onCashReceivedChange={setCashReceived}
            transactionReference={transactionReference}
            onTransactionReferenceChange={setTransactionReference}
            onSubmitSale={handleSubmitSale}
            isSubmitting={isSubmitting}
          />
        </div>
      </div>

      {/* 3. Sale Success Modal */}
      {showSuccessModal && completedSale && (
        <SaleSuccessModal
          sale={completedSale}
          cashReceived={Number(cashReceived) || completedSale.paidAmount}
          changeAmount={Math.max(
            0,
            (Number(cashReceived) || completedSale.paidAmount) - completedSale.grandTotal
          )}
          paymentMethod={paymentMethod}
          onNewSale={handleNewSale}
          onViewReceipt={() => {
            setShowSuccessModal(false);
            setShowReceiptPreview(true);
          }}
          onPrintReceipt={() => {
            setShowSuccessModal(false);
            setShowReceiptPreview(true);
            setTimeout(() => {
              window.print();
            }, 300);
          }}
        />
      )}

      {/* 4. Full Receipt Preview Modal */}
      {showReceiptPreview && completedSale && (
        <ReceiptPreview
          sale={completedSale}
          settings={businessSettings}
          onClose={() => setShowReceiptPreview(false)}
          cashReceived={Number(cashReceived) || completedSale.paidAmount}
          changeAmount={Math.max(
            0,
            (Number(cashReceived) || completedSale.paidAmount) - completedSale.grandTotal
          )}
          paymentMethod={paymentMethod}
          transactionReference={transactionReference}
        />
      )}
    </div>
  );
};

export default POSPage;
