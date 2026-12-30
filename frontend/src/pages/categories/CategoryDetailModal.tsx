import React from 'react';
import {
  X,
  Layers,
  FolderTree,
  Package,
  Calendar,
  Clock,
  Edit2,
  Plus,
  GitBranch,
} from 'lucide-react';
import type { Category } from '../../types';
import Badge from '../../components/common/Badge';
import { formatDate } from '../../utils';

interface CategoryDetailModalProps {
  isOpen: boolean;
  category: Category | null;
  subcategories: Category[];
  onClose: () => void;
  onEdit: (category: Category) => void;
  onAddSubcategory: (parentCategory: Category) => void;
}

export const CategoryDetailModal: React.FC<CategoryDetailModalProps> = ({
  isOpen,
  category,
  subcategories,
  onClose,
  onEdit,
  onAddSubcategory,
}) => {
  if (!isOpen || !category) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">{category.name}</h2>
                <Badge variant={category.active ? 'success' : 'neutral'} size="sm">
                  {category.active ? 'Active' : 'Inactive'}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 font-mono">Category ID: #{category.id}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Overview Cards */}
          <div className="grid grid-cols-2 gap-3.5">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                <FolderTree className="w-4 h-4 text-indigo-500" />
                Classification
              </div>
              <div className="text-sm font-semibold text-slate-800">
                {category.parentName ? (
                  <span className="flex items-center gap-1.5">
                    <span className="text-slate-500">{category.parentName}</span>
                    <span className="text-slate-400">/</span>
                    <span className="text-indigo-600 font-bold">{category.name}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                    Primary Root Category
                  </span>
                )}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                <Package className="w-4 h-4 text-emerald-500" />
                Catalog Products
              </div>
              <div className="text-sm font-semibold text-slate-900">
                <span className="text-lg font-bold text-emerald-700 mr-1.5">
                  {category.productCount ?? 0}
                </span>
                <span className="text-xs text-slate-500">items assigned</span>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Description
            </h3>
            <p className="text-sm text-slate-700 bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/70 leading-relaxed">
              {category.description || (
                <span className="italic text-slate-400">No description provided for this category.</span>
              )}
            </p>
          </div>

          {/* Nested Subcategories */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5 text-indigo-500" />
                Direct Subcategories ({subcategories.length})
              </h3>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAddSubcategory(category);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Subcategory
              </button>
            </div>

            {subcategories.length === 0 ? (
              <div className="p-4 bg-slate-50/60 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-400">
                No child categories nested under {category.name}.
              </div>
            ) : (
              <div className="border border-slate-200/80 rounded-xl divide-y divide-slate-100 overflow-hidden bg-white">
                {subcategories.map((child) => (
                  <div
                    key={child.id}
                    className="flex items-center justify-between px-3.5 py-2.5 text-xs hover:bg-slate-50/80 transition"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                      <span className="font-semibold text-slate-800">{child.name}</span>
                      <Badge variant={child.active ? 'success' : 'neutral'} size="sm">
                        {child.active ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                    <span className="text-slate-500 font-medium">
                      {child.productCount ?? 0} products
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Metadata timestamps */}
          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Created: {formatDate(category.createdAt)}</span>
            </div>
            <div className="flex items-center gap-1.5 justify-end">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>Updated: {formatDate(category.updatedAt)}</span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50/60">
          <button
            type="button"
            onClick={() => {
              onClose();
              onAddSubcategory(category);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition shadow-xs"
          >
            <Plus className="w-3.5 h-3.5 text-indigo-600" />
            Add Child Subcategory
          </button>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(category);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition"
            >
              <Edit2 className="w-3.5 h-3.5" />
              Edit Category
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CategoryDetailModal;
