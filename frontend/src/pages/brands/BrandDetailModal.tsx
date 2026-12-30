import React from 'react';
import {
  X,
  Award,
  Package,
  Calendar,
  Clock,
  Edit2,
} from 'lucide-react';
import type { Brand } from '../../types';
import Badge from '../../components/common/Badge';
import { formatDate } from '../../utils';

interface BrandDetailModalProps {
  isOpen: boolean;
  brand: Brand | null;
  onClose: () => void;
  onEdit: (brand: Brand) => void;
}

export const BrandDetailModal: React.FC<BrandDetailModalProps> = ({
  isOpen,
  brand,
  onClose,
  onEdit,
}) => {
  if (!isOpen || !brand) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-100 text-amber-600">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">{brand.name}</h2>
                <Badge variant={brand.active ? 'success' : 'neutral'} size="sm">
                  {brand.active ? 'Active' : 'Inactive'}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 font-mono">Brand ID: #{brand.id}</p>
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

        {/* Content */}
        <div className="p-6 space-y-5">
          {/* Assigned Products Card */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
              <Package className="w-4 h-4 text-emerald-500" />
              Catalog Items Manufactured
            </div>
            <div className="text-sm font-semibold text-slate-900">
              <span className="text-2xl font-bold text-emerald-700 mr-2">
                {brand.productCount ?? 0}
              </span>
              <span className="text-xs text-slate-500">products linked to this brand</span>
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Description & Manufacturer Notes
            </h3>
            <p className="text-sm text-slate-700 bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/70 leading-relaxed">
              {brand.description || (
                <span className="italic text-slate-400">No description provided for this brand.</span>
              )}
            </p>
          </div>

          {/* Timestamps */}
          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Created: {formatDate(brand.createdAt)}</span>
            </div>
            <div className="flex items-center gap-1.5 justify-end">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>Updated: {formatDate(brand.updatedAt)}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-slate-100 bg-slate-50/60">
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
              onEdit(brand);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition"
          >
            <Edit2 className="w-3.5 h-3.5" />
            Edit Brand
          </button>
        </div>
      </div>
    </div>
  );
};

export default BrandDetailModal;
