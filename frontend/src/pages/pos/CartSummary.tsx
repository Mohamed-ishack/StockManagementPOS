import React, { useState } from 'react';
import { Tag } from 'lucide-react';
import { formatCurrency } from '../../utils';

interface CartSummaryProps {
  subtotal: number;
  discount: number;
  onDiscountChange: (discount: number) => void;
  taxAmount: number;
  grandTotal: number;
}

export const CartSummary: React.FC<CartSummaryProps> = ({
  subtotal,
  discount,
  onDiscountChange,
  taxAmount,
  grandTotal,
}) => {
  const [showDiscountInput, setShowDiscountInput] = useState(false);

  return (
    <div className="bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/80 space-y-2 text-xs">
      {/* Subtotal */}
      <div className="flex justify-between items-center text-slate-600">
        <span>Subtotal</span>
        <span className="font-semibold text-slate-800">{formatCurrency(subtotal)}</span>
      </div>

      {/* Discount */}
      <div className="flex justify-between items-center text-slate-600">
        <button
          type="button"
          onClick={() => setShowDiscountInput(!showDiscountInput)}
          className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-medium underline transition"
        >
          <Tag className="w-3 h-3" />
          <span>{discount > 0 ? 'Edit Discount' : '+ Add Discount'}</span>
        </button>
        <span className="font-semibold text-rose-600">
          {discount > 0 ? `- ${formatCurrency(discount)}` : '₹0.00'}
        </span>
      </div>

      {/* Expandable Discount Input */}
      {showDiscountInput && (
        <div className="pt-1 pb-1 flex items-center space-x-2">
          <input
            type="number"
            min="0"
            max={subtotal}
            step="any"
            value={discount || ''}
            onChange={(e) => {
              const val = Math.max(0, Math.min(Number(e.target.value) || 0, subtotal));
              onDiscountChange(val);
            }}
            placeholder="Discount in ₹..."
            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
            autoFocus
          />
          {discount > 0 && (
            <button
              type="button"
              onClick={() => {
                onDiscountChange(0);
                setShowDiscountInput(false);
              }}
              className="px-2 py-1.5 text-[11px] text-slate-500 hover:text-slate-800 font-medium bg-white border border-slate-200 rounded-lg"
            >
              Clear
            </button>
          )}
        </div>
      )}

      {/* Tax if applicable */}
      {taxAmount > 0 && (
        <div className="flex justify-between items-center text-slate-600">
          <span>Taxes</span>
          <span className="font-semibold text-slate-800">{formatCurrency(taxAmount)}</span>
        </div>
      )}

      {/* Grand Total */}
      <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-900">
          Grand Total
        </span>
        <span className="text-lg font-black text-slate-900 tracking-tight">
          {formatCurrency(grandTotal)}
        </span>
      </div>
    </div>
  );
};

export default CartSummary;
