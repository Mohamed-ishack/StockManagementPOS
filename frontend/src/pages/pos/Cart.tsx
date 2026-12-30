import React from 'react';
import { ShoppingBag, Trash2, ArrowRight, Loader2 } from 'lucide-react';
import type { PaymentMethod } from '../../types';
import { formatCurrency } from '../../utils';
import { CartItem, type POSCartItem } from './CartItem';
import { CartSummary } from './CartSummary';
import { PaymentSelector } from './PaymentSelector';

interface CartProps {
  items: POSCartItem[];
  onUpdateQuantity: (productId: number, quantity: number) => void;
  onRemoveItem: (productId: number) => void;
  onClearCart: () => void;
  discount: number;
  onDiscountChange: (discount: number) => void;
  paymentMethod: PaymentMethod;
  onPaymentMethodChange: (method: PaymentMethod) => void;
  cashReceived: string;
  onCashReceivedChange: (val: string) => void;
  transactionReference: string;
  onTransactionReferenceChange: (val: string) => void;
  onSubmitSale: () => void;
  isSubmitting: boolean;
}

export const Cart: React.FC<CartProps> = ({
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  discount,
  onDiscountChange,
  paymentMethod,
  onPaymentMethodChange,
  cashReceived,
  onCashReceivedChange,
  transactionReference,
  onTransactionReferenceChange,
  onSubmitSale,
  isSubmitting,
}) => {
  // Calculations
  const subtotal = items.reduce(
    (sum, item) => sum + item.quantity * item.sellingPrice,
    0
  );

  const taxAmount = items.reduce((sum, item) => {
    const lineNet = item.quantity * item.sellingPrice;
    const lineDisc = item.discount || 0;
    const taxable = Math.max(0, lineNet - lineDisc);
    return sum + (taxable * (item.taxPercentage || 0)) / 100;
  }, 0);

  const grandTotal = Math.round(Math.max(0, subtotal - discount + taxAmount) * 100) / 100;
  const totalItemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  // Validation
  const numCash = Number(cashReceived) || 0;
  const isCashInsufficient =
    paymentMethod === 'CASH' && grandTotal > 0 && numCash < grandTotal;
  const canCheckout = items.length > 0 && !isCashInsufficient && !isSubmitting;

  return (
    <div className="flex flex-col h-full bg-white border-l border-slate-200">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <ShoppingBag className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-800">Current Order</h2>
            <p className="text-[11px] text-slate-400">
              {totalItemCount} {totalItemCount === 1 ? 'item' : 'items'}
            </p>
          </div>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearCart}
            disabled={isSubmitting}
            className="inline-flex items-center space-x-1 px-2.5 py-1 text-xs font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition disabled:opacity-50"
            title="Clear all items from cart"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {/* Cart Items List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2.5 min-h-0 scrollbar-thin scrollbar-thumb-slate-200">
        {items.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
            <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-300 mb-3">
              <ShoppingBag className="w-8 h-8 stroke-[1.5]" />
            </div>
            <p className="text-sm font-semibold text-slate-700">Order is Empty</p>
            <p className="text-xs text-slate-400 mt-1 max-w-[200px]">
              Select items from the catalog or scan a barcode to begin billing.
            </p>
          </div>
        ) : (
          items.map((item) => (
            <CartItem
              key={item.productId}
              item={item}
              onUpdateQuantity={onUpdateQuantity}
              onRemoveItem={onRemoveItem}
            />
          ))
        )}
      </div>

      {/* Cart Summary & Payment & Checkout */}
      {items.length > 0 && (
        <div className="p-4 border-t border-slate-100 bg-slate-50/40 space-y-3.5 flex-shrink-0">
          {/* Summary */}
          <CartSummary
            subtotal={subtotal}
            discount={discount}
            onDiscountChange={onDiscountChange}
            taxAmount={taxAmount}
            grandTotal={grandTotal}
          />

          {/* Payment Method Selector */}
          <PaymentSelector
            paymentMethod={paymentMethod}
            onPaymentMethodChange={onPaymentMethodChange}
            grandTotal={grandTotal}
            cashReceived={cashReceived}
            onCashReceivedChange={onCashReceivedChange}
            transactionReference={transactionReference}
            onTransactionReferenceChange={onTransactionReferenceChange}
          />

          {/* Complete Sale Button */}
          <button
            type="button"
            onClick={onSubmitSale}
            disabled={!canCheckout}
            className={`w-full py-3.5 px-4 rounded-xl font-bold text-sm shadow-md transition flex items-center justify-between ${
              canCheckout
                ? 'bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white shadow-emerald-600/20'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
            }`}
          >
            <span className="flex items-center space-x-2">
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-black/15">
                  F4 / ↵
                </span>
              )}
              <span>{isSubmitting ? 'Processing Sale...' : 'COMPLETE SALE'}</span>
            </span>

            <span className="flex items-center space-x-1.5 font-mono text-base">
              <span>{formatCurrency(grandTotal)}</span>
              {!isSubmitting && <ArrowRight className="w-4 h-4" />}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};

export default Cart;
