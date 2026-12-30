import React from 'react';
import { Search, X, Barcode } from 'lucide-react';

interface ProductSearchProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  onBarcodeSubmit?: (query: string) => void;
}

export const ProductSearch: React.FC<ProductSearchProps> = ({
  searchQuery,
  onSearchChange,
  inputRef,
  onBarcodeSubmit,
}) => {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchQuery.trim() && onBarcodeSubmit) {
      e.preventDefault();
      onBarcodeSubmit(searchQuery.trim());
    }
  };

  return (
    <div className="relative w-full">
      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
        <Search className="w-4 h-4" />
      </div>

      <input
        ref={inputRef}
        type="text"
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Scan barcode or search products by name, SKU..."
        className="w-full pl-10 pr-20 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs transition placeholder:text-slate-400"
      />

      <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center space-x-1">
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
            aria-label="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        <div className="hidden sm:flex items-center text-slate-300 pl-1 border-l border-slate-200">
          <Barcode className="w-4 h-4 text-slate-400" />
        </div>
      </div>
    </div>
  );
};

export default ProductSearch;
