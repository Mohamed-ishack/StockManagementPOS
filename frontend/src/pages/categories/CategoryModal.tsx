import React, { useState, useEffect } from 'react';
import { X, Layers, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { Category, CategoryFormData } from '../../types';
import categoryService from '../../services/categoryService';
import { useToast } from '../../context/ToastContext';

interface CategoryModalProps {
  isOpen: boolean;
  category: Category | null;
  initialParentId?: number | null;
  categoriesList: Category[];
  onClose: () => void;
  onSaved: (savedCategory: Category) => void;
}

export const CategoryModal: React.FC<CategoryModalProps> = ({
  isOpen,
  category,
  initialParentId = null,
  categoriesList,
  onClose,
  onSaved,
}) => {
  const { success, error: toastError } = useToast();
  const isEditing = Boolean(category);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [parentId, setParentId] = useState<number | null>(null);
  const [active, setActive] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (category) {
        setName(category.name);
        setDescription(category.description || '');
        setParentId(category.parentId || null);
        setActive(category.active);
      } else {
        setName('');
        setDescription('');
        setParentId(initialParentId || null);
        setActive(true);
      }
      setFormError(null);
    }
  }, [isOpen, category, initialParentId]);

  if (!isOpen) return null;

  // Filter out the category itself and its descendants from parent options when editing to prevent cycles
  const getDescendantIds = (catId: number): Set<number> => {
    const descendants = new Set<number>();
    const stack = [catId];
    while (stack.length > 0) {
      const current = stack.pop()!;
      descendants.add(current);
      categoriesList
        .filter((c) => c.parentId === current)
        .forEach((c) => stack.push(c.id));
    }
    return descendants;
  };

  const disallowedParentIds = category ? getDescendantIds(category.id) : new Set<number>();
  const parentCandidates = categoriesList.filter((c) => !disallowedParentIds.has(c.id));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();

    if (!trimmedName) {
      setFormError('Category name is required.');
      return;
    }

    if (trimmedName.length > 100) {
      setFormError('Category name must not exceed 100 characters.');
      return;
    }

    if (description.length > 255) {
      setFormError('Description must not exceed 255 characters.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    const payload: CategoryFormData = {
      name: trimmedName,
      description: description.trim() || undefined,
      parentId: parentId || null,
      active,
    };

    try {
      if (isEditing && category) {
        const updated = await categoryService.updateCategory(category.id, payload);
        success(`Category "${updated.name}" updated successfully.`);
        onSaved(updated);
      } else {
        const created = await categoryService.createCategory(payload);
        success(`Category "${created.name}" created successfully.`);
        onSaved(created);
      }
      onClose();
    } catch (err: unknown) {
      const errObj = err as { message?: string; data?: { message?: string } };
      const msg =
        errObj?.data?.message ||
        errObj?.message ||
        'Failed to save category. Please check your input.';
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
            <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-100/80 text-indigo-600">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {isEditing ? 'Edit Category' : 'Create New Category'}
              </h2>
              <p className="text-xs text-slate-500">
                {isEditing
                  ? `Update details and classification for #${category?.id}`
                  : 'Define a product classification or taxonomy branch'}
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

        {/* Modal Body / Form */}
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
              Category Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              autoFocus
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Beverages, Electronics, Office Supplies..."
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition"
            />
            <div className="flex justify-between text-[11px] text-slate-400">
              <span>Unique classification identifier</span>
              <span>{name.length}/100</span>
            </div>
          </div>

          {/* Parent Category Field */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-700">
              Parent Category (Hierarchy)
            </label>
            <select
              value={parentId ?? ''}
              onChange={(e) => {
                const val = e.target.value;
                setParentId(val ? Number(val) : null);
              }}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition cursor-pointer"
            >
              <option value="">None (Top-Level Root Category)</option>
              {parentCandidates.map((parent) => (
                <option key={parent.id} value={parent.id}>
                  {parent.parentName ? `${parent.parentName} → ` : ''}
                  {parent.name}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-400">
              Assign to a parent to create nested subcategories, or leave empty for a primary category.
            </p>
          </div>

          {/* Description Field */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-700">
              Description
            </label>
            <textarea
              rows={3}
              maxLength={255}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional overview of types of products grouped under this category..."
              className="w-full px-3.5 py-2 text-sm bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition resize-none"
            />
            <div className="flex justify-end text-[11px] text-slate-400">
              <span>{description.length}/255</span>
            </div>
          </div>

          {/* Active Status Switch */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-800 block">Category Status</span>
              <span className="text-[11px] text-slate-400">
                Inactive categories are hidden from POS and catalog dropdowns.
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
                  <span>{isEditing ? 'Save Changes' : 'Create Category'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CategoryModal;
