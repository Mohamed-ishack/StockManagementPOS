import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Award,
  Plus,
  RefreshCw,
  Package,
  CheckCircle2,
  XCircle,
  Edit2,
  Trash2,
  Eye,
} from 'lucide-react';
import brandService from '../../services/brandService';
import type { Brand, BrandFilterParams, PageResponse } from '../../types';
import { Table, type Column } from '../../components/common/Table';
import Pagination from '../../components/common/Pagination';
import FilterBar from '../../components/common/FilterBar';
import Badge from '../../components/common/Badge';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils';
import BrandModal from './BrandModal';
import BrandDetailModal from './BrandDetailModal';

export const BrandList: React.FC = () => {
  const { success, error: toastError } = useToast();

  // Data states
  const [brandPage, setBrandPage] = useState<PageResponse<Brand> | null>(null);
  const [allBrands, setAllBrands] = useState<Brand[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters & Pagination
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(10);

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null);

  const [detailBrand, setDetailBrand] = useState<Brand | null>(null);
  const [brandToDelete, setBrandToDelete] = useState<Brand | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Fetch full brand catalog for metrics
  const fetchAllBrands = useCallback(async () => {
    try {
      const data = await brandService.getAllBrands();
      setAllBrands(data);
    } catch (err) {
      console.error('Failed to load full brand catalog', err);
    }
  }, []);

  // Fetch paginated brands for the table
  const fetchBrands = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const params: BrandFilterParams = {
        page,
        size: pageSize,
        sort: `${sortBy},${sortDirection}`,
      };

      if (search.trim()) params.search = search.trim();
      if (statusFilter !== '') params.active = statusFilter === 'true';

      const data = await brandService.getBrands(params);
      setBrandPage(data);
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        'Failed to load brands. Please check server connectivity.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, sortBy, sortDirection, search, statusFilter]);

  useEffect(() => {
    fetchBrands();
  }, [fetchBrands]);

  useEffect(() => {
    fetchAllBrands();
  }, [fetchAllBrands]);

  // Calculate overview metrics
  const metrics = useMemo(() => {
    const total = allBrands.length;
    const active = allBrands.filter((b) => b.active).length;
    const inactive = total - active;
    const totalProducts = allBrands.reduce((sum, b) => sum + (b.productCount || 0), 0);

    return { total, active, inactive, totalProducts };
  }, [allBrands]);

  // Handle column sorting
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
    setPage(0);
  };

  const hasActiveFilters = Boolean(search || statusFilter !== '');

  // Quick toggle active status
  const handleToggleStatus = async (brand: Brand) => {
    try {
      const nextStatus = !brand.active;
      await brandService.toggleStatus(brand.id, nextStatus);
      success(`Brand "${brand.name}" is now ${nextStatus ? 'Active' : 'Inactive'}.`);
      fetchBrands();
      fetchAllBrands();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to update brand status';
      toastError(msg);
    }
  };

  // Delete or Deactivate confirmation
  const handleConfirmDelete = async () => {
    if (!brandToDelete) return;
    setIsDeleting(true);
    try {
      const result = await brandService.deleteBrand(brandToDelete.id);
      const isStillActive = result.active;
      if (isStillActive === false) {
        success(
          `Brand "${brandToDelete.name}" has associated products and was safely deactivated.`
        );
      } else {
        success(`Brand "${brandToDelete.name}" was permanently removed.`);
      }
      setBrandToDelete(null);
      fetchBrands();
      fetchAllBrands();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to delete brand';
      toastError(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  // Open modal for new brand
  const handleOpenCreateModal = () => {
    setEditingBrand(null);
    setIsModalOpen(true);
  };

  // Open modal for editing
  const handleOpenEditModal = (brand: Brand) => {
    setEditingBrand(brand);
    setIsModalOpen(true);
  };

  const handleBrandSaved = () => {
    fetchBrands();
    fetchAllBrands();
  };

  // Table columns definition
  const columns: Column<Brand>[] = [
    {
      key: 'name',
      header: 'Brand / Manufacturer',
      sortable: true,
      render: (brand) => (
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl shrink-0 bg-amber-50 border border-amber-100 text-amber-600">
            <Award className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => setDetailBrand(brand)}
              className="font-semibold text-slate-900 hover:text-indigo-600 transition text-left truncate block max-w-xs"
            >
              {brand.name}
            </button>
            {brand.description ? (
              <p className="text-xs text-slate-400 truncate max-w-sm">{brand.description}</p>
            ) : (
              <span className="text-[11px] text-slate-300 italic">No description</span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'productCount',
      header: 'Assigned Products',
      sortable: false,
      render: (brand) => (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-full">
          <Package className="w-3.5 h-3.5 text-emerald-600" />
          {brand.productCount ?? 0} items
        </span>
      ),
    },
    {
      key: 'active',
      header: 'Status',
      sortable: true,
      render: (brand) => (
        <button
          type="button"
          onClick={() => handleToggleStatus(brand)}
          title="Click to toggle status"
          className="cursor-pointer"
        >
          <Badge variant={brand.active ? 'success' : 'neutral'} size="sm">
            {brand.active ? 'Active' : 'Inactive'}
          </Badge>
        </button>
      ),
    },
    {
      key: 'createdAt',
      header: 'Created On',
      sortable: true,
      render: (brand) => (
        <span className="text-xs text-slate-500">{formatDate(brand.createdAt)}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (brand) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => setDetailBrand(brand)}
            title="View Details"
            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleOpenEditModal(brand)}
            title="Edit Brand"
            className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setBrandToDelete(brand)}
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
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Brand Management</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
              Manufacturers
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Manufacturer and brand tracking, supplier origin tags, and product associations.
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              fetchBrands();
              fetchAllBrands();
            }}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition shadow-xs disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm hover:shadow transition"
          >
            <Plus className="w-4 h-4" />
            Add Brand
          </button>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Brands
            </span>
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{metrics.total}</div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Configured manufacturers</span>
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
          <span className="text-[11px] text-slate-400 mt-0.5 block">Active catalog brands</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Inactive Brands
            </span>
            <div className="p-2 rounded-xl bg-slate-100 text-slate-500">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-700 mt-2">{metrics.inactive}</div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Archived / discontinued</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Linked Products
            </span>
            <div className="p-2 rounded-xl bg-violet-50 text-violet-600">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-violet-700 mt-2">{metrics.totalProducts}</div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Catalog products manufactured</span>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="space-y-4">
        {/* Filter Bar */}
        <FilterBar
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(0);
          }}
          searchPlaceholder="Search brands by manufacturer name or notes..."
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
        </FilterBar>

        {/* Table or States */}
        {errorMessage ? (
          <ErrorState
            message={errorMessage}
            onRetry={() => {
              fetchBrands();
              fetchAllBrands();
            }}
          />
        ) : !isLoading && brandPage?.content.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-8">
            <EmptyState
              title={hasActiveFilters ? 'No matching brands found' : 'No brands registered yet'}
              description={
                hasActiveFilters
                  ? 'Try adjusting your search criteria or reset filters to see all brands.'
                  : 'Get started by creating your brand catalog to assign manufacturers to your products.'
              }
              actionLabel={hasActiveFilters ? 'Reset Filters' : 'Create Brand'}
              onAction={hasActiveFilters ? handleResetFilters : handleOpenCreateModal}
            />
          </div>
        ) : (
          <div className="space-y-0">
            <Table<Brand>
              columns={columns}
              data={brandPage?.content || []}
              keyExtractor={(item) => item.id}
              sortBy={sortBy}
              sortDirection={sortDirection}
              onSort={handleSort}
              isLoading={isLoading}
            />

            {brandPage && (
              <Pagination
                currentPage={brandPage.number}
                totalPages={brandPage.totalPages}
                totalElements={brandPage.totalElements}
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

      {/* Add / Edit Brand Modal */}
      <BrandModal
        isOpen={isModalOpen}
        brand={editingBrand}
        onClose={() => setIsModalOpen(false)}
        onSaved={handleBrandSaved}
      />

      {/* Brand Detail Modal */}
      <BrandDetailModal
        isOpen={Boolean(detailBrand)}
        brand={detailBrand}
        onClose={() => setDetailBrand(null)}
        onEdit={(b) => handleOpenEditModal(b)}
      />

      {/* Delete / Deactivate Confirm Modal */}
      <ConfirmDialog
        isOpen={Boolean(brandToDelete)}
        title="Deactivate or Delete Brand"
        message={
          brandToDelete
            ? `Are you sure you want to delete or deactivate "${brandToDelete.name}"? If it has associated products in your inventory catalog, it will be safely deactivated to preserve historical data. Otherwise, it will be deleted permanently.`
            : ''
        }
        confirmLabel="Confirm"
        isDestructive={true}
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setBrandToDelete(null)}
      />
    </div>
  );
};

export default BrandList;
