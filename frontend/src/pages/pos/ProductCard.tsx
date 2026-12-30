import React from 'react';
import { Package, Plus, Check } from 'lucide-react';
import type { Product } from '../../types';
import { formatCurrency } from '../../utils';

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
  cartQuantity?: number;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onAddToCart,
  cartQuantity = 0,
}) => {
  const stock = Number(product.currentStock ?? 0);
  const minStock = Number(product.minimumStock ?? 5);
  const isOutOfStock = stock <= 0;
  const isLowStock = !isOutOfStock && stock <= minStock;
  const isMaxInCart = !isOutOfStock && cartQuantity >= stock;

  return (
    <div
      onClick={() => {
        if (!isOutOfStock && !isMaxInCart) {
          onAddToCart(product);
        }
      }}
      className={`relative bg-white rounded-2xl border transition-all duration-150 flex flex-col justify-between overflow-hidden shadow-2xs group ${
        isOutOfStock
          ? 'border-slate-200 opacity-60 cursor-not-allowed'
          : isMaxInCart
          ? 'border-indigo-200 bg-indigo-50/20'
          : 'border-slate-200/90 hover:border-indigo-400 hover:shadow-md cursor-pointer'
      }`}
    >
      {/* Top Media / Thumbnail */}
      <div className="relative h-28 bg-slate-50 flex items-center justify-center p-3 border-b border-slate-100">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-contain"
            onError={(e) => {
              // fallback if broken image
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
        ) : (
          <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 group-hover:text-indigo-500 group-hover:bg-indigo-50 transition">
            <Package className="w-6 h-6 stroke-[1.5]" />
          </div>
        )}

        {/* Stock Badge */}
        <div className="absolute top-2 right-2">
          {isOutOfStock ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
              OUT OF STOCK
            </span>
          ) : isLowStock ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
              Low: {stock} {product.unitShortName || ''}
            </span>
          ) : (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
              Stock: {stock} {product.unitShortName || ''}
            </span>
          )}
        </div>

        {/* In-cart count badge */}
        {cartQuantity > 0 && (
          <div className="absolute top-2 left-2 inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-600 text-white shadow-xs">
            <Check className="w-3 h-3" />
            <span>{cartQuantity} in cart</span>
          </div>
        )}
      </div>

      {/* Info & Pricing */}
      <div className="p-3 flex-1 flex flex-col justify-between">
        <div>
          <h3
            className="text-xs font-bold text-slate-800 line-clamp-2 leading-tight group-hover:text-indigo-600 transition"
            title={product.name}
          >
            {product.name}
          </h3>
          <p className="text-[10px] text-slate-400 font-mono mt-0.5 truncate">
            {product.sku || product.barcode || `ID: #${product.id}`}
          </p>
        </div>

        <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 block leading-none">Price</span>
            <span className="text-sm font-extrabold text-slate-900">
              {formatCurrency(product.sellingPrice)}
            </span>
          </div>

          <button
            type="button"
            disabled={isOutOfStock || isMaxInCart}
            onClick={(e) => {
              e.stopPropagation();
              onAddToCart(product);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center space-x-1 transition shadow-2xs ${
              isOutOfStock
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                : isMaxInCart
                ? 'bg-indigo-100 text-indigo-700 cursor-default'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white active:scale-95'
            }`}
          >
            {!isOutOfStock && <Plus className="w-3.5 h-3.5" />}
            <span>{isOutOfStock ? 'Out of Stock' : isMaxInCart ? 'Max Stock' : 'Add'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
