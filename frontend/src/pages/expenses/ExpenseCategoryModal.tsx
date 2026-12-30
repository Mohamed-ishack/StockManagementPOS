import React, { useState, useEffect } from 'react';
import {
  X,
  Tag,
  Plus,
  Edit2,
  Trash2,
  AlertCircle,
  CheckCircle2,
  FolderPlus,
  Layers,
} from 'lucide-react';
import type { ExpenseCategory, ExpenseCategoryFormData } from '../../types';
import expenseService from '../../services/expenseService';
import { useToast } from '../../context/ToastContext';

interface ExpenseCategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCategoriesChanged: () => void;
}

export const ExpenseCategoryModal: React.FC<ExpenseCategoryModalProps> = ({
  isOpen,
  onClose,
  onCategoriesChanged,
}) => {
  const { success, error: toastError } = useToast();

  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Form states
  const [editingCategory, setEditingCategory] = useState<ExpenseCategory | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Deletion state
  const [categoryToDelete, setCategoryToDelete] = useState<ExpenseCategory | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [forceDelete, setForceDelete] = useState(false);

  // Fetch categories
  const fetchCategories = async () => {
    setIsLoading(true);
    try {
      const data = await expenseService.getCategories();
      setCategories(data);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to load expense categories';
      toastError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchCategories();
      resetForm();
    }
  }, [isOpen]);

  const resetForm = () => {
    setEditingCategory(null);
    setName('');
    setDescription('');
    setFormError(null);
  };

  const handleEditClick = (category: ExpenseCategory) => {
    setEditingCategory(category);
    setName(category.name);
    setDescription(category.description || '');
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError('Category name is required');
      return;
    }
    if (trimmedName.length > 100) {
      setFormError('Category name must not exceed 100 characters');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      const payload: ExpenseCategoryFormData = {
        name: trimmedName,
        description: description.trim() || undefined,
      };

      if (editingCategory) {
        await expenseService.updateCategory(editingCategory.id, payload);
        success(`Expense category "${trimmedName}" updated successfully`);
      } else {
        await expenseService.createCategory(payload);
        success(`Expense category "${trimmedName}" created successfully`);
      }

      resetForm();
      fetchCategories();
      onCategoriesChanged();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to save expense category';
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!categoryToDelete) return;

    setIsDeleting(true);
    try {
      await expenseService.deleteCategory(categoryToDelete.id, forceDelete);
      success(
        forceDelete
          ? `Category "${categoryToDelete.name}" permanently deleted`
          : `Category "${categoryToDelete.name}" deactivated successfully`
      );
      setCategoryToDelete(null);
      setForceDelete(false);
      fetchCategories();
      onCategoriesChanged();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to delete expense category';
      toastError(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
        <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
          {/* Header */}
          <div className="px-6 py-4.5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-indigo-500/20 rounded-xl text-indigo-300">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white tracking-wide">
                  Expense Categories
                </h3>
                <p className="text-xs text-slate-300">
                  Organize overhead and classify operational expenditures
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto space-y-6">
            {/* Form Section */}
            <form onSubmit={handleSubmit} className="p-4.5 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-sm font-semibold text-slate-800">
                  <FolderPlus className="w-4 h-4 text-indigo-600" />
                  <span>{editingCategory ? 'Edit Category' : 'Add New Category'}</span>
                </div>
                {editingCategory && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="text-xs text-slate-500 hover:text-slate-800 underline transition"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center space-x-2 text-xs text-rose-700">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Office Supplies, Electricity"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Description <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. Monthly utilities and rent"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center space-x-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 shadow-sm transition disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : editingCategory ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  <span>{editingCategory ? 'Update Category' : 'Save Category'}</span>
                </button>
              </div>
            </form>

            {/* Existing Categories List */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Active Categories ({categories.length})
                </h4>
              </div>

              {isLoading ? (
                <div className="py-8 text-center text-xs text-slate-400">Loading categories...</div>
              ) : categories.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  No active categories found. Add your first category above.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="p-3 bg-white border border-slate-200 rounded-xl hover:border-indigo-200 hover:shadow-xs transition flex items-center justify-between group"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center space-x-2">
                          <Tag className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
                          <span className="font-semibold text-xs text-slate-800 truncate">
                            {cat.name}
                          </span>
                        </div>
                        {cat.description && (
                          <p className="text-[11px] text-slate-500 truncate mt-0.5 pl-5">
                            {cat.description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center space-x-1 opacity-80 group-hover:opacity-100 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEditClick(cat)}
                          title="Edit Category"
                          className="p-1 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-md transition"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCategoryToDelete(cat);
                            setForceDelete(false);
                          }}
                          title="Deactivate or Delete Category"
                          className="p-1 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-md transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Delete / Deactivate Category Confirmation Dialog */}
      {categoryToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-md p-6 bg-white rounded-2xl shadow-xl border border-slate-100">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2.5 rounded-full bg-rose-100 text-rose-600">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900">
                Deactivate or Delete Category
              </h3>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              Are you sure you want to remove category{' '}
              <span className="font-semibold text-slate-900">"{categoryToDelete.name}"</span>?
            </p>

            <div className="mt-4 p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <label className="flex items-start space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={forceDelete}
                  onChange={(e) => setForceDelete(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                />
                <span className="text-xs text-slate-700">
                  <span className="font-semibold text-rose-700">Permanent Hard Delete</span> (Only works if no past expenses reference this category. Otherwise, it will be safely deactivated).
                </span>
              </label>
            </div>

            <div className="mt-6 flex items-center justify-end space-x-3">
              <button
                type="button"
                onClick={() => setCategoryToDelete(null)}
                disabled={isDeleting}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 disabled:opacity-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition shadow-sm disabled:opacity-50"
              >
                {isDeleting && (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                )}
                <span>{forceDelete ? 'Delete Permanently' : 'Deactivate Category'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ExpenseCategoryModal;
