import React, { useState, useEffect } from 'react';
import { X, Scale, AlertCircle, CheckCircle2, Sparkles, Hash } from 'lucide-react';
import type { Unit, UnitFormData } from '../../types';
import unitService from '../../services/unitService';
import { useToast } from '../../context/ToastContext';

interface UnitModalProps {
  isOpen: boolean;
  unit: Unit | null;
  onClose: () => void;
  onSaved: (savedUnit: Unit) => void;
}

interface QuickPreset {
  name: string;
  shortName: string;
  allowDecimal: boolean;
}

const COMMON_PRESETS: QuickPreset[] = [
  { name: 'Piece', shortName: 'pc', allowDecimal: false },
  { name: 'Kilogram', shortName: 'kg', allowDecimal: true },
  { name: 'Gram', shortName: 'g', allowDecimal: true },
  { name: 'Liter', shortName: 'L', allowDecimal: true },
  { name: 'Meter', shortName: 'm', allowDecimal: true },
  { name: 'Box', shortName: 'box', allowDecimal: false },
  { name: 'Dozen', shortName: 'doz', allowDecimal: false },
  { name: 'Pack', shortName: 'pk', allowDecimal: false },
];

export const UnitModal: React.FC<UnitModalProps> = ({
  isOpen,
  unit,
  onClose,
  onSaved,
}) => {
  const { success, error: toastError } = useToast();
  const isEditing = Boolean(unit);

  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [allowDecimal, setAllowDecimal] = useState(false);
  const [active, setActive] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (unit) {
        setName(unit.name);
        setShortName(unit.shortName);
        setAllowDecimal(unit.allowDecimal ?? false);
        setActive(unit.active);
      } else {
        setName('');
        setShortName('');
        setAllowDecimal(false);
        setActive(true);
      }
      setFormError(null);
    }
  }, [isOpen, unit]);

  if (!isOpen) return null;

  const handleApplyPreset = (preset: QuickPreset) => {
    setName(preset.name);
    setShortName(preset.shortName);
    setAllowDecimal(preset.allowDecimal);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedShortName = shortName.trim();

    if (!trimmedName) {
      setFormError('Unit name is required.');
      return;
    }

    if (trimmedName.length > 50) {
      setFormError('Unit name must not exceed 50 characters.');
      return;
    }

    if (!trimmedShortName) {
      setFormError('Short name / symbol is required.');
      return;
    }

    if (trimmedShortName.length > 20) {
      setFormError('Short name must not exceed 20 characters.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    const payload: UnitFormData = {
      name: trimmedName,
      shortName: trimmedShortName,
      allowDecimal,
      active,
    };

    try {
      if (isEditing && unit) {
        const updated = await unitService.updateUnit(unit.id, payload);
        success(`Unit "${updated.name}" (${updated.shortName}) updated successfully.`);
        onSaved(updated);
      } else {
        const created = await unitService.createUnit(payload);
        success(`Unit "${created.name}" (${created.shortName}) created successfully.`);
        onSaved(created);
      }
      onClose();
    } catch (err: unknown) {
      const errObj = err as { message?: string; data?: { message?: string } };
      const msg =
        errObj?.data?.message ||
        errObj?.message ||
        'Failed to save unit. Please check your input.';
      setFormError(msg);
      toastError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-100 bg-slate-50/60">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-100/80 text-indigo-600">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {isEditing ? 'Edit Unit of Measure' : 'Create Unit of Measure'}
              </h2>
              <p className="text-xs text-slate-500">
                {isEditing
                  ? `Update measurement attributes and decimal rules for #${unit?.id}`
                  : 'Define measurement standard and decimal precision rules'}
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

          {/* Quick presets (only in create mode) */}
          {!isEditing && (
            <div className="p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-900">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                Quick Presets:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {COMMON_PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => handleApplyPreset(p)}
                    className="px-2.5 py-1 text-xs font-medium rounded-lg bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 transition shadow-2xs"
                  >
                    {p.name} ({p.shortName})
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Unit Name and Symbol row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Unit Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                autoFocus
                maxLength={50}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Kilogram, Piece, Liter"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition"
              />
              <span className="text-[11px] text-slate-400 block">Full descriptive name</span>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Short Symbol / Code <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={20}
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                placeholder="e.g. kg, pc, L, m, box"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition uppercase"
              />
              <span className="text-[11px] text-slate-400 block">Used in invoices & POS tables</span>
            </div>
          </div>

          {/* Decimal Rules Switch */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Hash className="w-4 h-4 text-indigo-600" />
                <span className="text-xs font-semibold text-slate-900">
                  Allow Decimal Fractions (0.01)
                </span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowDecimal}
                  onChange={(e) => setAllowDecimal(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              {allowDecimal ? (
                <span className="text-emerald-700 font-medium">
                  ✔ Fractions permitted. Users can purchase, stock, or sell fractional amounts (e.g. 2.75 {shortName || 'units'}). Suitable for weighed, volume, or length goods.
                </span>
              ) : (
                <span className="text-slate-500">
                  ✖ Integers only. Quantities must be whole numbers (e.g. 1, 2, 5). Protects discrete items (pieces, boxes) from accidental decimal input.
                </span>
              )}
            </p>
          </div>

          {/* Active Status Switch */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-800 block">Unit Status</span>
              <span className="text-[11px] text-slate-400">
                Inactive units are hidden from new product creation forms.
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
                  <span>{isEditing ? 'Save Changes' : 'Create Unit'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UnitModal;
