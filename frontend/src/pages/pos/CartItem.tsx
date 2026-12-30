import React from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { formatCurrency } from '../../utils';

export interface POSCartItem {
  productId: number;
  productName: string;
  sku: string;
  barcode?: string;
  unitShortName?: string;
  sellingPrice: number;
  availableStock: number;
  quantity: number;
  discount: number;
  taxPercentage: number;
}

interface CartItemProps {
  item: POSCartItem;
  onUpdateQuantity: (productId: number, quantity: number) => void;
  onRemoveItem: (productId: number) => void;
}

export const CartItem: React.FC<CartItemProps> = ({
  item,
  onUpdateQuantity,
  onRemoveItem,
}) => {
  const lineTotal = item.quantity * item.sellingPrice - (item.discount || 0);
  const isMaxStock = item.quantity >= item.availableStock;

  return (
    <div className="p-3 bg-white rounded-xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition space-y-2">
      {/* Top: Name & Remove */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4
            className="text-xs font-bold text-slate-900 truncate leading-snug"
            title={item.productName}
          >
            {item.productName}
          </h4>
          <div className="flex items-center space-x-2 text-[10px] text-slate-400 font-mono mt-0.5">
            <span>{item.sku}</span>
            <span>•</span>
            <span className="text-slate-600 font-sans font-medium">
              {formatCurrency(item.sellingPrice)} each
            </span>
            {item.taxPercentage > 0 && (
              <span className="text-indigo-600 font-medium">
                +{item.taxPercentage}% tax
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onRemoveItem(item.productId)}
          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition flex-shrink-0"
          title="Remove from cart"
          aria-label={`Remove ${item.productName}`}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Bottom: Stepper & Line Total */}
      <div className="flex items-center justify-between pt-1 border-t border-slate-100">
        {/* Quantity Controls */}
        <div className="flex items-center space-x-1.5 bg-slate-50 p-0.5 rounded-lg border border-slate-200">
          <button
            type="button"
            onClick={() => onUpdateQuantity(item.productId, item.quantity - 1)}
            disabled={item.quantity <= 1}
            className="w-6 h-6 rounded flex items-center justify-center text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition shadow-2xs"
            aria-label="Decrease quantity"
          >
            <Minus className="w-3 h-3" />
          </button>

          <span className="w-7 text-center text-xs font-bold font-mono text-slate-900 select-none">
            {item.quantity}
          </span>

          <button
            type="button"
            onClick={() => onUpdateQuantity(item.productId, item.quantity + 1)}
            disabled={isMaxStock}
            className="w-6 h-6 rounded flex items-center justify-center text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition shadow-2xs"
            title={isMaxStock ? 'Max stock reached' : 'Increase quantity'}
            aria-label="Increase quantity"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>

        {/* Line Total */}
        <div className="text-right">
          <span className="text-xs font-extrabold text-slate-900">
            {formatCurrency(lineTotal)}
          </span>
          {isMaxStock && (
            <span className="text-[9px] text-amber-600 block leading-tight font-medium">
              Max available ({item.availableStock})
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default CartItem;
