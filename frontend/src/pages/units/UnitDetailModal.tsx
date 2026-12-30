import React from 'react';
import {
  X,
  Scale,
  Package,
  Calendar,
  Clock,
  Edit2,
  Hash,
  CheckCircle2,
} from 'lucide-react';
import type { Unit } from '../../types';
import Badge from '../../components/common/Badge';
import { formatDate } from '../../utils';

interface UnitDetailModalProps {
  isOpen: boolean;
  unit: Unit | null;
  onClose: () => void;
  onEdit: (unit: Unit) => void;
}

export const UnitDetailModal: React.FC<UnitDetailModalProps> = ({
  isOpen,
  unit,
  onClose,
  onEdit,
}) => {
  if (!isOpen || !unit) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">{unit.name}</h2>
                <span className="px-2 py-0.5 rounded-md font-mono text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {unit.shortName}
                </span>
                <Badge variant={unit.active ? 'success' : 'neutral'} size="sm">
                  {unit.active ? 'Active' : 'Inactive'}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 font-mono">Unit ID: #{unit.id}</p>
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
          {/* Key metrics cards */}
          <div className="grid grid-cols-2 gap-3.5">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                <Hash className="w-4 h-4 text-indigo-500" />
                Quantity Precision
              </div>
              <div className="text-sm font-semibold text-slate-800">
                {unit.allowDecimal ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 font-bold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Decimals Allowed
                  </span>
                ) : (
                  <span className="text-slate-700 font-medium">Whole Units Only</span>
                )}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                <Package className="w-4 h-4 text-emerald-500" />
                Catalog Products
              </div>
              <div className="text-sm font-semibold text-slate-900">
                <span className="text-2xl font-bold text-emerald-700 mr-2">
                  {unit.productCount ?? 0}
                </span>
                <span className="text-xs text-slate-500">items measured in {unit.shortName}</span>
              </div>
            </div>
          </div>

          {/* Decimal rules explanation */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Decimal Precision Rule
            </h3>
            <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/70 text-xs text-slate-600 leading-relaxed">
              {unit.allowDecimal ? (
                <p>
                  Products utilizing <strong>{unit.name} ({unit.shortName})</strong> support fractional stock quantities (e.g. 1.25 {unit.shortName}, 0.50 {unit.shortName}) across purchase receipts, inventory counts, and POS sales receipts.
                </p>
              ) : (
                <p>
                  Products utilizing <strong>{unit.name} ({unit.shortName})</strong> enforce strict whole integer counts (e.g. 1, 2, 5 {unit.shortName}). Fractional transactions are prevented to guarantee discrete stock unit counts.
                </p>
              )}
            </div>
          </div>

          {/* Timestamps */}
          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Created: {formatDate(unit.createdAt)}</span>
            </div>
            <div className="flex items-center gap-1.5 justify-end">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>Updated: {formatDate(unit.updatedAt)}</span>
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
              onEdit(unit);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition"
          >
            <Edit2 className="w-3.5 h-3.5" />
            Edit Unit
          </button>
        </div>
      </div>
    </div>
  );
};

export default UnitDetailModal;
