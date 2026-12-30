import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Scale,
  Plus,
  RefreshCw,
  Package,
  CheckCircle2,
  XCircle,
  Hash,
  Edit2,
  Trash2,
  Eye,
} from 'lucide-react';
import unitService from '../../services/unitService';
import type { Unit, UnitFilterParams, PageResponse } from '../../types';
import { Table, type Column } from '../../components/common/Table';
import Pagination from '../../components/common/Pagination';
import FilterBar from '../../components/common/FilterBar';
import Badge from '../../components/common/Badge';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils';
import UnitModal from './UnitModal';
import UnitDetailModal from './UnitDetailModal';

export const UnitList: React.FC = () => {
  const { success, error: toastError } = useToast();

  // Data states
  const [unitPage, setUnitPage] = useState<PageResponse<Unit> | null>(null);
  const [allUnits, setAllUnits] = useState<Unit[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters & Pagination
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [decimalFilter, setDecimalFilter] = useState<string>(''); // '' | 'true' | 'false'
  const [sortBy, setSortBy] = useState<string>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(10);

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null);

  const [detailUnit, setDetailUnit] = useState<Unit | null>(null);
  const [unitToDelete, setUnitToDelete] = useState<Unit | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Fetch full unit list for summary metrics
  const fetchAllUnits = useCallback(async () => {
    try {
      const data = await unitService.getAllUnits();
      setAllUnits(data);
    } catch (err) {
      console.error('Failed to load full units list', err);
    }
  }, []);

  // Fetch paginated units for table
  const fetchUnits = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const params: UnitFilterParams = {
        page,
        size: pageSize,
        sort: `${sortBy},${sortDirection}`,
      };

      if (search.trim()) params.search = search.trim();
      if (statusFilter !== '') params.active = statusFilter === 'true';

      const data = await unitService.getUnits(params);
      setUnitPage(data);
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        'Failed to load units. Please check server connectivity.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, sortBy, sortDirection, search, statusFilter]);

  useEffect(() => {
    fetchUnits();
  }, [fetchUnits]);

  useEffect(() => {
    fetchAllUnits();
  }, [fetchAllUnits]);

  // Calculate overview metrics
  const metrics = useMemo(() => {
    const total = allUnits.length;
    const active = allUnits.filter((u) => u.active).length;
    const decimalAllowed = allUnits.filter((u) => u.allowDecimal).length;
    const wholeOnly = total - decimalAllowed;
    const totalProducts = allUnits.reduce((sum, u) => sum + (u.productCount || 0), 0);

    return { total, active, decimalAllowed, wholeOnly, totalProducts };
  }, [allUnits]);

  // Client-side filtering for decimal filter if selected
  const displayItems = useMemo(() => {
    if (!unitPage) return [];
    let items = unitPage.content;

    if (decimalFilter === 'true') {
      items = items.filter((u) => u.allowDecimal);
    } else if (decimalFilter === 'false') {
      items = items.filter((u) => !u.allowDecimal);
    }

    return items;
  }, [unitPage, decimalFilter]);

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
    setDecimalFilter('');
    setPage(0);
  };

  const hasActiveFilters = Boolean(search || statusFilter !== '' || decimalFilter !== '');

  // Quick toggle active status
  const handleToggleStatus = async (unit: Unit) => {
    try {
      const nextStatus = !unit.active;
      await unitService.toggleStatus(unit.id, nextStatus);
      success(`Unit "${unit.name}" is now ${nextStatus ? 'Active' : 'Inactive'}.`);
      fetchUnits();
      fetchAllUnits();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to update unit status';
      toastError(msg);
    }
  };

  // Delete or Deactivate confirmation
  const handleConfirmDelete = async () => {
    if (!unitToDelete) return;
    setIsDeleting(true);
    try {
      const result = await unitService.deleteUnit(unitToDelete.id);
      const isStillActive = result.active;
      if (isStillActive === false) {
        success(
          `Unit "${unitToDelete.name}" (${unitToDelete.shortName}) has associated catalog products and was safely deactivated.`
        );
      } else {
        success(`Unit "${unitToDelete.name}" (${unitToDelete.shortName}) was permanently removed.`);
      }
      setUnitToDelete(null);
      fetchUnits();
      fetchAllUnits();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to delete unit';
      toastError(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  // Open modal for new unit
  const handleOpenCreateModal = () => {
    setEditingUnit(null);
    setIsModalOpen(true);
  };

  // Open modal for editing
  const handleOpenEditModal = (unit: Unit) => {
    setEditingUnit(unit);
    setIsModalOpen(true);
  };

  const handleUnitSaved = () => {
    fetchUnits();
    fetchAllUnits();
  };

  // Table columns definition
  const columns: Column<Unit>[] = [
    {
      key: 'name',
      header: 'Unit Name',
      sortable: true,
      render: (unit) => (
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl shrink-0 bg-indigo-50 border border-indigo-100 text-indigo-600">
            <Scale className="w-4 h-4" />
          </div>
          <button
            type="button"
            onClick={() => setDetailUnit(unit)}
            className="font-semibold text-slate-900 hover:text-indigo-600 transition text-left"
          >
            {unit.name}
          </button>
        </div>
      ),
    },
    {
      key: 'shortName',
      header: 'Symbol / Code',
      sortable: true,
      render: (unit) => (
        <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 border border-slate-200">
          {unit.shortName}
        </span>
      ),
    },
    {
      key: 'allowDecimal',
      header: 'Decimal Precision',
      sortable: false,
      render: (unit) => (
        unit.allowDecimal ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Decimals Allowed (0.01)
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
            <Hash className="w-3.5 h-3.5 text-slate-400" />
            Whole Integers Only
          </span>
        )
      ),
    },
    {
      key: 'productCount',
      header: 'Assigned Products',
      sortable: false,
      render: (unit) => (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-full">
          <Package className="w-3.5 h-3.5 text-emerald-600" />
          {unit.productCount ?? 0} items
        </span>
      ),
    },
    {
      key: 'active',
      header: 'Status',
      sortable: true,
      render: (unit) => (
        <button
          type="button"
          onClick={() => handleToggleStatus(unit)}
          title="Click to toggle status"
          className="cursor-pointer"
        >
          <Badge variant={unit.active ? 'success' : 'neutral'} size="sm">
            {unit.active ? 'Active' : 'Inactive'}
          </Badge>
        </button>
      ),
    },
    {
      key: 'createdAt',
      header: 'Created On',
      sortable: true,
      render: (unit) => (
        <span className="text-xs text-slate-500">{formatDate(unit.createdAt)}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (unit) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => setDetailUnit(unit)}
            title="View Details"
            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleOpenEditModal(unit)}
            title="Edit Unit"
            className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setUnitToDelete(unit)}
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
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Unit Management</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
              Measurement
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Units of measurement, short symbols, and decimal precision rules for inventory and sales.
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              fetchUnits();
              fetchAllUnits();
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
            Add Unit
          </button>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Units
            </span>
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <Scale className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{metrics.total}</div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Measurement standards</span>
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
          <span className="text-[11px] text-slate-400 mt-0.5 block">Enabled for new products</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Decimals Allowed
            </span>
            <div className="p-2 rounded-xl bg-sky-50 text-sky-600">
              <Hash className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-sky-700 mt-2">{metrics.decimalAllowed}</div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Fractions allowed (kg, L)</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Whole Only
            </span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-amber-700 mt-2">{metrics.wholeOnly}</div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Integers only (piece, box)</span>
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
          <span className="text-[11px] text-slate-400 mt-0.5 block">Catalog items measured</span>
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
          searchPlaceholder="Search units by name or symbol (e.g. Kilogram, kg)..."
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

          {/* Decimal Filter */}
          <select
            value={decimalFilter}
            onChange={(e) => {
              setDecimalFilter(e.target.value);
              setPage(0);
            }}
            className="bg-slate-50 border border-slate-200 rounded-lg text-xs py-2 px-3 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium cursor-pointer"
          >
            <option value="">All Decimal Rules</option>
            <option value="true">Decimals Allowed (e.g. 1.50)</option>
            <option value="false">Whole Numbers Only (e.g. 1)</option>
          </select>
        </FilterBar>

        {/* Table or States */}
        {errorMessage ? (
          <ErrorState
            message={errorMessage}
            onRetry={() => {
              fetchUnits();
              fetchAllUnits();
            }}
          />
        ) : !isLoading && displayItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-8">
            <EmptyState
              title={hasActiveFilters ? 'No matching units found' : 'No units configured yet'}
              description={
                hasActiveFilters
                  ? 'Try adjusting your search query or reset the filters to see all measurement standards.'
                  : 'Get started by creating your units of measurement (e.g., Piece, Kilogram, Liter).'
              }
              actionLabel={hasActiveFilters ? 'Reset Filters' : 'Create Unit'}
              onAction={hasActiveFilters ? handleResetFilters : handleOpenCreateModal}
            />
          </div>
        ) : (
          <div className="space-y-0">
            <Table<Unit>
              columns={columns}
              data={displayItems}
              keyExtractor={(item) => item.id}
              sortBy={sortBy}
              sortDirection={sortDirection}
              onSort={handleSort}
              isLoading={isLoading}
            />

            {unitPage && (
              <Pagination
                currentPage={unitPage.number}
                totalPages={unitPage.totalPages}
                totalElements={unitPage.totalElements}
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

      {/* Add / Edit Unit Modal */}
      <UnitModal
        isOpen={isModalOpen}
        unit={editingUnit}
        onClose={() => setIsModalOpen(false)}
        onSaved={handleUnitSaved}
      />

      {/* Unit Detail Modal */}
      <UnitDetailModal
        isOpen={Boolean(detailUnit)}
        unit={detailUnit}
        onClose={() => setDetailUnit(null)}
        onEdit={(u) => handleOpenEditModal(u)}
      />

      {/* Delete / Deactivate Confirm Modal */}
      <ConfirmDialog
        isOpen={Boolean(unitToDelete)}
        title="Deactivate or Delete Unit"
        message={
          unitToDelete
            ? `Are you sure you want to delete or deactivate "${unitToDelete.name}" (${unitToDelete.shortName})? If products are using this unit of measure, it will be safely deactivated to preserve inventory calculations and historical sales.`
            : ''
        }
        confirmLabel="Confirm"
        isDestructive={true}
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setUnitToDelete(null)}
      />
    </div>
  );
};

export default UnitList;
