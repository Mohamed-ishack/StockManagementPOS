import React from 'react';
import { PackageSearch } from 'lucide-react';
import type { Product } from '../../types';
import ProductCard from './ProductCard';

interface ProductGridProps {
  products: Product[];
  isLoading: boolean;
  onAddToCart: (product: Product) => void;
  getCartQuantity: (productId: number) => number;
  onClearFilters?: () => void;
}

export const ProductGrid: React.FC<ProductGridProps> = ({
  products,
  isLoading,
  onAddToCart,
  getCartQuantity,
  onClearFilters,
}) => {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="h-56 bg-white rounded-2xl border border-slate-200/80 p-3 flex flex-col justify-between animate-pulse"
          >
            <div className="h-28 bg-slate-100 rounded-xl w-full" />
            <div className="space-y-2 mt-3">
              <div className="h-3 bg-slate-100 rounded w-3/4" />
              <div className="h-2.5 bg-slate-100 rounded w-1/2" />
            </div>
            <div className="flex justify-between items-center pt-2">
              <div className="h-4 bg-slate-100 rounded w-1/3" />
              <div className="h-7 bg-slate-100 rounded-xl w-14" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-dashed border-slate-200 bg-white/50">
        <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center mb-3">
          <PackageSearch className="w-6 h-6 stroke-[1.5]" />
        </div>
        <h3 className="text-sm font-bold text-slate-800">No Products Found</h3>
        <p className="text-xs text-slate-400 max-w-xs mt-1">
          No catalog items match your search or category filter.
        </p>
        {onClearFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="mt-4 px-3.5 py-1.5 text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition"
          >
            Reset Filters
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          onAddToCart={onAddToCart}
          cartQuantity={getCartQuantity(product.id)}
        />
      ))}
    </div>
  );
};

export default ProductGrid;
