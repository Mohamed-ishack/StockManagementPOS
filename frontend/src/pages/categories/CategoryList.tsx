import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Layers,
  Plus,
  RefreshCw,
  FolderTree,
  GitBranch,
  Package,
  CheckCircle2,
  List,
  Edit2,
  Trash2,
  Eye,
} from 'lucide-react';
import categoryService from '../../services/categoryService';
import type { Category, CategoryFilterParams, PageResponse } from '../../types';
import { Table, type Column } from '../../components/common/Table';
import Pagination from '../../components/common/Pagination';
import FilterBar from '../../components/common/FilterBar';
import Badge from '../../components/common/Badge';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils';
import CategoryModal from './CategoryModal';
import CategoryDetailModal from './CategoryDetailModal';
import CategoryHierarchyView from './CategoryHierarchyView';

type ViewMode = 'table' | 'hierarchy';

export const CategoryList: React.FC = () => {
  const { success, error: toastError } = useToast();

  // View mode
  const [viewMode, setViewMode] = useState<ViewMode>('table');

  // Data states
  const [categoryPage, setCategoryPage] = useState<PageResponse<Category> | null>(null);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters & Pagination
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [hierarchyFilter, setHierarchyFilter] = useState<string>(''); // '' | 'root' | 'sub'
  const [sortBy, setSortBy] = useState<string>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(10);

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [initialParentId, setInitialParentId] = useState<number | null>(null);

  const [detailCategory, setDetailCategory] = useState<Category | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Fetch full category catalog (for metrics, hierarchy view, and parent dropdown)
  const fetchAllCategories = useCallback(async () => {
    try {
      const data = await categoryService.getAllCategories();
      setAllCategories(data);
    } catch (err) {
      console.error('Failed to load full category list', err);
    }
  }, []);

  // Fetch paginated categories for the table
  const fetchCategories = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const params: CategoryFilterParams = {
        page,
        size: pageSize,
        sort: `${sortBy},${sortDirection}`,
      };

      if (search.trim()) params.search = search.trim();
      if (statusFilter !== '') params.active = statusFilter === 'true';

      const data = await categoryService.getCategories(params);
      setCategoryPage(data);
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        'Failed to load categories. Please check server connectivity.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, sortBy, sortDirection, search, statusFilter]);

  // Initial load and refetch triggers
  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    fetchAllCategories();
  }, [fetchAllCategories]);

  // Calculate high-level summary metrics
  const metrics = useMemo(() => {
    const total = allCategories.length;
    const active = allCategories.filter((c) => c.active).length;
    const roots = allCategories.filter((c) => !c.parentId).length;
    const sub = allCategories.filter((c) => Boolean(c.parentId)).length;
    const totalProducts = allCategories.reduce((sum, c) => sum + (c.productCount || 0), 0);

    return { total, active, roots, sub, totalProducts };
  }, [allCategories]);

  // Client-side filtering for hierarchy if selected on the table page
  const displayItems = useMemo(() => {
    if (!categoryPage) return [];
    let items = categoryPage.content;

    if (hierarchyFilter === 'root') {
      items = items.filter((c) => !c.parentId);
    } else if (hierarchyFilter === 'sub') {
      items = items.filter((c) => Boolean(c.parentId));
    }

    return items;
  }, [categoryPage, hierarchyFilter]);

  // Sorting handler
  const handleSort = (columnKey: string) => {
    if (sortBy === columnKey) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(columnKey);
      setSortDirection('asc');
    }
    setPage(0);
  };

  // Reset filters
  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('');
    setHierarchyFilter('');
    setPage(0);
  };

  const hasActiveFilters = Boolean(search || statusFilter !== '' || hierarchyFilter !== '');

  // Quick toggle active status
  const handleToggleStatus = async (category: Category) => {
    try {
      const nextStatus = !category.active;
      await categoryService.toggleStatus(category.id, nextStatus);
      success(`Category "${category.name}" is now ${nextStatus ? 'Active' : 'Inactive'}.`);
      fetchCategories();
      fetchAllCategories();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to update category status';
      toastError(msg);
    }
  };

  // Delete or Deactivate confirmation
  const handleConfirmDelete = async () => {
    if (!categoryToDelete) return;
    setIsDeleting(true);
    try {
      const result = await categoryService.deleteCategory(categoryToDelete.id);
      const isStillActive = result.active;
      if (isStillActive === false) {
        success(
          `Category "${categoryToDelete.name}" has associated products or children and was safely deactivated.`
        );
      } else {
        success(`Category "${categoryToDelete.name}" was permanently removed.`);
      }
      setCategoryToDelete(null);
      fetchCategories();
      fetchAllCategories();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to delete category';
      toastError(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  // Open modal for new category
  const handleOpenCreateModal = (parentId: number | null = null) => {
    setEditingCategory(null);
    setInitialParentId(parentId);
    setIsModalOpen(true);
  };

  // Open modal for editing
  const handleOpenEditModal = (category: Category) => {
    setEditingCategory(category);
    setInitialParentId(null);
    setIsModalOpen(true);
  };

  // Handle saved category
  const handleCategorySaved = () => {
    fetchCategories();
    fetchAllCategories();
  };

  // Table columns definition
  const columns: Column<Category>[] = [
    {
      key: 'name',
      header: 'Category Name',
      sortable: true,
      render: (cat) => {
        const isRoot = !cat.parentId;
        return (
          <div className="flex items-center gap-3">
            <div
              className={`p-2.5 rounded-xl shrink-0 ${
                isRoot
                  ? 'bg-indigo-50 border border-indigo-100 text-indigo-600'
                  : 'bg-sky-50 border border-sky-100 text-sky-600'
              }`}
            >
              {isRoot ? <FolderTree className="w-4 h-4" /> : <Layers className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => setDetailCategory(cat)}
                className="font-semibold text-slate-900 hover:text-indigo-600 transition text-left truncate block max-w-xs"
              >
                {cat.name}
              </button>
              {cat.description ? (
                <p className="text-xs text-slate-400 truncate max-w-sm">{cat.description}</p>
              ) : (
                <span className="text-[11px] text-slate-300 italic">No description</span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'parentName',
      header: 'Classification Level',
      sortable: false,
      render: (cat) => {
        if (!cat.parentId) {
          return (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/60">
              <FolderTree className="w-3 h-3" />
              Root Category
            </span>
          );
        }
        return (
          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
              {cat.parentName || `Parent #${cat.parentId}`}
            </span>
            <span className="text-slate-400">→</span>
            <span className="font-semibold text-slate-900">{cat.name}</span>
          </div>
        );
      },
    },
    {
      key: 'subcategories',
      header: 'Subcategories',
      sortable: false,
      render: (cat) => {
        const childCount = allCategories.filter((c) => c.parentId === cat.id).length;
        if (childCount === 0) {
          return <span className="text-xs text-slate-400">-</span>;
        }
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
            <GitBranch className="w-3 h-3 text-indigo-500" />
            {childCount} {childCount === 1 ? 'child' : 'children'}
          </span>
        );
      },
    },
    {
      key: 'productCount',
      header: 'Products',
      sortable: false,
      render: (cat) => (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-full">
          <Package className="w-3.5 h-3.5 text-emerald-600" />
          {cat.productCount ?? 0}
        </span>
      ),
    },
    {
      key: 'active',
      header: 'Status',
      sortable: true,
      render: (cat) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleToggleStatus(cat)}
            title="Click to toggle status"
            className="cursor-pointer"
          >
            <Badge variant={cat.active ? 'success' : 'neutral'} size="sm">
              {cat.active ? 'Active' : 'Inactive'}
            </Badge>
          </button>
        </div>
      ),
    },
    {
      key: 'createdAt',
      header: 'Created On',
      sortable: true,
      render: (cat) => (
        <span className="text-xs text-slate-500">{formatDate(cat.createdAt)}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (cat) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => setDetailCategory(cat)}
            title="View Details"
            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleOpenCreateModal(cat.id)}
            title="Add Subcategory under this"
            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleOpenEditModal(cat)}
            title="Edit Category"
            className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setCategoryToDelete(cat)}
            title="Deactivate / Delete"
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Category Management</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
              Taxonomy
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Organize product classifications, parent hierarchies, and catalog structures.
          </p>
        </div>

        {/* View switcher and Actions */}
        <div className="flex items-center gap-2.5">
          {/* View Mode Toggle Button Group */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/80">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                viewMode === 'table'
                  ? 'bg-white text-indigo-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('hierarchy')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                viewMode === 'hierarchy'
                  ? 'bg-white text-indigo-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FolderTree className="w-3.5 h-3.5" />
              Hierarchy Tree
            </button>
          </div>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={() => {
              fetchCategories();
              fetchAllCategories();
            }}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition shadow-xs disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          {/* Add Category Button */}
          <button
            type="button"
            onClick={() => handleOpenCreateModal()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm hover:shadow transition"
          >
            <Plus className="w-4 h-4" />
            Add Category
          </button>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Categories
            </span>
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{metrics.total}</div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Configured catalog groups</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Active Status
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-2">{metrics.active}</div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Available for products & POS</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Root Categories
            </span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <FolderTree className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-amber-700 mt-2">{metrics.roots}</div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Top-level primary branches</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Subcategories
            </span>
            <div className="p-2 rounded-xl bg-sky-50 text-sky-600">
              <GitBranch className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-sky-700 mt-2">{metrics.sub}</div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Nested child branches</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Catalog Items
            </span>
            <div className="p-2 rounded-xl bg-violet-50 text-violet-600">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-violet-700 mt-2">{metrics.totalProducts}</div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Total assigned products</span>
        </div>
      </div>

      {/* Main Content Area */}
      {viewMode === 'hierarchy' ? (
        <CategoryHierarchyView
          categories={allCategories}
          onViewDetails={(cat) => setDetailCategory(cat)}
          onEdit={(cat) => handleOpenEditModal(cat)}
          onAddSubcategory={(cat) => handleOpenCreateModal(cat.id)}
          onToggleStatus={(cat) => handleToggleStatus(cat)}
          onDelete={(cat) => setCategoryToDelete(cat)}
        />
      ) : (
        <div className="space-y-4">
          {/* Filter Bar */}
          <FilterBar
            search={search}
            onSearchChange={(val) => {
              setSearch(val);
              setPage(0);
            }}
            searchPlaceholder="Search categories by name or description..."
            hasActiveFilters={hasActiveFilters}
            onReset={handleResetFilters}
          >
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(0);
              }}
              className="bg-slate-50 border border-slate-200 rounded-lg text-xs py-2 px-3 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium cursor-pointer"
            >
              <option value="">All Statuses</option>
              <option value="true">Active Only</option>
              <option value="false">Inactive Only</option>
            </select>

            {/* Hierarchy Level Filter */}
            <select
              value={hierarchyFilter}
              onChange={(e) => {
                setHierarchyFilter(e.target.value);
                setPage(0);
              }}
              className="bg-slate-50 border border-slate-200 rounded-lg text-xs py-2 px-3 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium cursor-pointer"
            >
              <option value="">All Hierarchies</option>
              <option value="root">Root Categories Only</option>
              <option value="sub">Subcategories Only</option>
            </select>
          </FilterBar>

          {/* Table or States */}
          {errorMessage ? (
            <ErrorState
              message={errorMessage}
              onRetry={() => {
                fetchCategories();
                fetchAllCategories();
              }}
            />
          ) : !isLoading && displayItems.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-8">
              <EmptyState
                title={hasActiveFilters ? 'No matching categories found' : 'No categories created yet'}
                description={
                  hasActiveFilters
                    ? 'Try adjusting your search terms or reset the filters to see all classifications.'
                    : 'Get started by creating your primary root categories or importing initial product groups.'
                }
                actionLabel={hasActiveFilters ? 'Reset Filters' : 'Create Category'}
                onAction={hasActiveFilters ? handleResetFilters : () => handleOpenCreateModal()}
              />
            </div>
          ) : (
            <div className="space-y-0">
              <Table<Category>
                columns={columns}
                data={displayItems}
                keyExtractor={(item) => item.id}
                sortBy={sortBy}
                sortDirection={sortDirection}
                onSort={handleSort}
                isLoading={isLoading}
              />

              {categoryPage && (
                <Pagination
                  currentPage={categoryPage.number}
                  totalPages={categoryPage.totalPages}
                  totalElements={categoryPage.totalElements}
                  pageSize={pageSize}
                  onPageChange={(p) => setPage(p)}
                  onPageSizeChange={(sz) => {
                    setPageSize(sz);
                    setPage(0);
                  }}
                />
              )}
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Category Modal */}
      <CategoryModal
        isOpen={isModalOpen}
        category={editingCategory}
        initialParentId={initialParentId}
        categoriesList={allCategories}
        onClose={() => setIsModalOpen(false)}
        onSaved={handleCategorySaved}
      />

      {/* Category Detail Modal */}
      <CategoryDetailModal
        isOpen={Boolean(detailCategory)}
        category={detailCategory}
        subcategories={
          detailCategory
            ? allCategories.filter((c) => c.parentId === detailCategory.id)
            : []
        }
        onClose={() => setDetailCategory(null)}
        onEdit={(cat) => handleOpenEditModal(cat)}
        onAddSubcategory={(parent) => handleOpenCreateModal(parent.id)}
      />

      {/* Delete / Deactivate Confirm Modal */}
      <ConfirmDialog
        isOpen={Boolean(categoryToDelete)}
        title="Deactivate or Delete Category"
        message={
          categoryToDelete
            ? `Are you sure you want to delete or deactivate "${categoryToDelete.name}"? If it has associated products or child subcategories, it will be safely deactivated to preserve relational integrity. Otherwise, it will be deleted permanently.`
            : ''
        }
        confirmLabel="Confirm"
        isDestructive={true}
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setCategoryToDelete(null)}
      />
    </div>
  );
};

export default CategoryList;
