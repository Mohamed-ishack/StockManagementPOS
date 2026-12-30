import React, { useState, useEffect } from 'react';
import { X, Award, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { Brand, BrandFormData } from '../../types';
import brandService from '../../services/brandService';
import { useToast } from '../../context/ToastContext';

interface BrandModalProps {
  isOpen: boolean;
  brand: Brand | null;
  onClose: () => void;
  onSaved: (savedBrand: Brand) => void;
}

export const BrandModal: React.FC<BrandModalProps> = ({
  isOpen,
  brand,
  onClose,
  onSaved,
}) => {
  const { success, error: toastError } = useToast();
  const isEditing = Boolean(brand);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [active, setActive] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (brand) {
        setName(brand.name);
        setDescription(brand.description || '');
        setActive(brand.active);
      } else {
        setName('');
        setDescription('');
        setActive(true);
      }
      setFormError(null);
    }
  }, [isOpen, brand]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();

    if (!trimmedName) {
      setFormError('Brand name is required.');
      return;
    }

    if (trimmedName.length > 100) {
      setFormError('Brand name must not exceed 100 characters.');
      return;
    }

    if (description.length > 255) {
      setFormError('Description must not exceed 255 characters.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    const payload: BrandFormData = {
      name: trimmedName,
      description: description.trim() || undefined,
      active,
    };

    try {
      if (isEditing && brand) {
        const updated = await brandService.updateBrand(brand.id, payload);
        success(`Brand "${updated.name}" updated successfully.`);
        onSaved(updated);
      } else {
        const created = await brandService.createBrand(payload);
        success(`Brand "${created.name}" created successfully.`);
        onSaved(created);
      }
      onClose();
    } catch (err: unknown) {
      const errObj = err as { message?: string; data?: { message?: string } };
      const msg =
        errObj?.data?.message ||
        errObj?.message ||
        'Failed to save brand. Please check your input.';
      setFormError(msg);
      toastError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all duration-200">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-100 bg-slate-50/60">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-100/80 text-amber-600">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {isEditing ? 'Edit Brand' : 'Create New Brand'}
              </h2>
              <p className="text-xs text-slate-500">
                {isEditing
                  ? `Update manufacturer specifications for #${brand?.id}`
                  : 'Register a manufacturer or product brand'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4.5">
          {formError && (
            <div className="p-3.5 bg-rose-50 border border-rose-200/90 rounded-xl flex items-start gap-3 text-rose-800 text-xs">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{formError}</div>
            </div>
          )}

          {/* Name Field */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-700">
              Brand / Manufacturer Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              autoFocus
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Samsung, Apple, Nestle, Nike..."
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 focus:bg-white transition"
            />
            <div className="flex justify-between text-[11px] text-slate-400">
              <span>Unique brand name in catalog</span>
              <span>{name.length}/100</span>
            </div>
          </div>

          {/* Description Field */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-700">
              Description / Notes
            </label>
            <textarea
              rows={3}
              maxLength={255}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional notes regarding the manufacturer, supplier origin, or warranty lines..."
              className="w-full px-3.5 py-2 text-sm bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 focus:bg-white transition resize-none"
            />
            <div className="flex justify-end text-[11px] text-slate-400">
              <span>{description.length}/255</span>
            </div>
          </div>

          {/* Active Status Switch */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-800 block">Brand Status</span>
              <span className="text-[11px] text-slate-400">
                Inactive brands are hidden from product creation dropdowns.
              </span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
              <span className="ml-2.5 text-xs font-semibold text-slate-700">
                {active ? 'Active' : 'Inactive'}
              </span>
            </label>
          </div>

          {/* Footer Actions */}
          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm hover:shadow transition disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isEditing ? 'Save Changes' : 'Create Brand'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BrandModal;
