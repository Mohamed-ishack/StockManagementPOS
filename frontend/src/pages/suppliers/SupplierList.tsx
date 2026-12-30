import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Truck,
  Plus,
  RefreshCw,
  CheckCircle2,
  Edit2,
  Trash2,
  Eye,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  Phone,
  Mail,
  MapPin,
} from 'lucide-react';
import supplierService from '../../services/supplierService';
import type { Supplier, SupplierFilterParams, PageResponse } from '../../types';
import { Table, type Column } from '../../components/common/Table';
import Pagination from '../../components/common/Pagination';
import FilterBar from '../../components/common/FilterBar';
import Badge from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils';
import SupplierModal from './SupplierModal';
import SupplierDetailModal from './SupplierDetailModal';

export const SupplierList: React.FC = () => {
  const { success, error: toastError } = useToast();

  // Data states
  const [supplierPage, setSupplierPage] = useState<PageResponse<Supplier> | null>(null);
  const [allSuppliers, setAllSuppliers] = useState<Supplier[]>([]);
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
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);

  const [detailSupplier, setDetailSupplier] = useState<Supplier | null>(null);
  const [supplierToDelete, setSupplierToDelete] = useState<Supplier | null>(null);
  const [forceDelete, setForceDelete] = useState<boolean>(false);
  const [deleteWarning, setDeleteWarning] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Fetch full supplier directory for overview metrics
  const fetchAllSuppliers = useCallback(async () => {
    try {
      const data = await supplierService.getAllSuppliers();
      setAllSuppliers(data);
    } catch (err) {
      console.error('Failed to load full supplier catalog', err);
    }
  }, []);

  // Fetch paginated suppliers for table
  const fetchSuppliers = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const params: SupplierFilterParams = {
        page,
        size: pageSize,
        sort: `${sortBy},${sortDirection}`,
      };

      if (search.trim()) params.search = search.trim();
      if (statusFilter !== '') params.active = statusFilter === 'true';

      const data = await supplierService.getSuppliers(params);
      setSupplierPage(data);
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        'Failed to load suppliers. Please check server connectivity.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, sortBy, sortDirection, search, statusFilter]);

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  useEffect(() => {
    fetchAllSuppliers();
  }, [fetchAllSuppliers]);

  // Overview metrics
  const metrics = useMemo(() => {
    const total = allSuppliers.length;
    const active = allSuppliers.filter((s) => s.active).length;
    const totalOutstanding = allSuppliers.reduce(
      (acc, s) => acc + (s.currentBalance > 0 ? s.currentBalance : 0),
      0
    );
    const totalPurchases = allSuppliers.reduce((acc, s) => acc + (s.totalPurchases || 0), 0);

    return {
      total,
      active,
      inactive: total - active,
      totalOutstanding,
      totalPurchases,
    };
  }, [allSuppliers]);

  const handleSort = (columnKey: string) => {
    if (sortBy === columnKey) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(columnKey);
      setSortDirection('asc');
    }
    setPage(0);
  };

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('');
    setSortBy('name');
    setSortDirection('asc');
    setPage(0);
  };

  const hasActiveFilters = Boolean(search || statusFilter !== '');

  // Toggle supplier active status
  const handleToggleStatus = async (supplier: Supplier) => {
    const newStatus = !supplier.active;
    try {
      const updated = await supplierService.toggleStatus(supplier.id, newStatus);
      success(
        `Supplier "${updated.name}" is now ${updated.active ? 'active' : 'inactive'}.`
      );
      fetchSuppliers();
      fetchAllSuppliers();
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message || 'Failed to update supplier status';
      toastError(msg);
    }
  };

  // Delete supplier handler (supports standard and force delete)
  const handleDeleteSupplier = async (forceParam?: boolean) => {
    if (!supplierToDelete) return;
    const isForce = forceParam !== undefined ? forceParam : forceDelete;
    setIsDeleting(true);
    setDeleteWarning(null);
    try {
      const result = await supplierService.deleteSupplier(supplierToDelete.id, isForce);
      success(result.message);
      setSupplierToDelete(null);
      setForceDelete(false);
      setDeleteWarning(null);
      fetchSuppliers();
      fetchAllSuppliers();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to delete supplier';
      setDeleteWarning(msg);
      if (!isForce) {
        setForceDelete(true);
      }
      toastError(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  // Deactivate supplier instead handler
  const handleDeactivateInstead = async () => {
    if (!supplierToDelete) return;
    setIsDeleting(true);
    try {
      await supplierService.toggleStatus(supplierToDelete.id, false);
      success(`Supplier "${supplierToDelete.name}" deactivated successfully.`);
      setSupplierToDelete(null);
      setForceDelete(false);
      setDeleteWarning(null);
      fetchSuppliers();
      fetchAllSuppliers();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to deactivate supplier';
      toastError(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  // Open modal for new supplier
  const handleOpenCreateModal = () => {
    setEditingSupplier(null);
    setIsModalOpen(true);
  };

  // Open modal for editing
  const handleOpenEditModal = (supplier: Supplier) => {
    setEditingSupplier(supplier);
    setIsModalOpen(true);
  };

  const handleSupplierSaved = () => {
    fetchSuppliers();
    fetchAllSuppliers();
  };

  // Table columns definition
  const columns: Column<Supplier>[] = [
    {
      key: 'name',
      header: 'Supplier & Company',
      sortable: true,
      render: (supplier) => {
        const initials = supplier.name
          .split(' ')
          .map((n) => n[0])
          .slice(0, 2)
          .join('')
          .toUpperCase();

        return (
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-bold text-xs shadow-xs flex-shrink-0">
              {initials || <Truck className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDetailSupplier(supplier)}
                  className="font-bold text-slate-900 hover:text-indigo-600 transition truncate text-left"
                >
                  {supplier.name}
                </button>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                {supplier.companyName && (
                  <span className="font-medium text-slate-700 truncate max-w-[180px]">
                    {supplier.companyName}
                  </span>
                )}
                {supplier.gstNumber && (
                  <span className="bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded font-mono text-[10px]">
                    GST: {supplier.gstNumber}
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'phone',
      header: 'Contact Details',
      sortable: false,
      render: (supplier) => (
        <div className="space-y-1 text-xs">
          <div className="flex items-center text-slate-700 font-medium space-x-1.5">
            <Phone className="w-3.5 h-3.5 text-slate-400" />
            <a href={`tel:${supplier.phone}`} className="hover:text-indigo-600">
              {supplier.phone}
            </a>
          </div>
          {supplier.email && (
            <div className="flex items-center text-slate-500 space-x-1.5">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <a
                href={`mailto:${supplier.email}`}
                className="hover:text-indigo-600 truncate max-w-[160px]"
              >
                {supplier.email}
              </a>
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'city',
      header: 'Location',
      sortable: true,
      render: (supplier) => (
        <div className="text-xs text-slate-600 flex items-center space-x-1.5">
          <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
          <span>
            {supplier.city
              ? `${supplier.city}${supplier.state ? `, ${supplier.state}` : ''}`
              : '—'}
          </span>
        </div>
      ),
    },
    {
      key: 'purchaseCount',
      header: 'Purchases',
      sortable: true,
      className: 'text-center',
      render: (supplier) => (
        <div className="text-center">
          <span className="font-semibold text-slate-800 text-xs">
            {supplier.purchaseCount ?? 0}
          </span>
          <span className="text-[11px] text-slate-400 block">orders</span>
        </div>
      ),
    },
    {
      key: 'currentBalance',
      header: 'Accounts Payable',
      sortable: true,
      className: 'text-right',
      render: (supplier) => {
        const balance = supplier.currentBalance ?? 0;
        return (
          <div className="text-right">
            <span
              className={`font-bold text-sm ${
                balance > 0 ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {formatCurrency(balance)}
            </span>
            <span className="text-[10px] text-slate-400 block">
              {balance > 0 ? 'Pending payable' : 'Cleared'}
            </span>
          </div>
        );
      },
    },
    {
      key: 'active',
      header: 'Status',
      sortable: true,
      className: 'text-center',
      render: (supplier) => (
        <div className="flex items-center justify-center space-x-2">
          <Badge variant={supplier.active ? 'success' : 'neutral'} size="sm">
            {supplier.active ? 'Active' : 'Inactive'}
          </Badge>
          <button
            type="button"
            onClick={() => handleToggleStatus(supplier)}
            title={supplier.active ? 'Click to deactivate' : 'Click to activate'}
            className="p-1 text-slate-400 hover:text-slate-600 rounded transition"
          >
            <div
              className={`w-2.5 h-2.5 rounded-full ${
                supplier.active ? 'bg-emerald-500' : 'bg-slate-300'
              }`}
            />
          </button>
        </div>
      ),
    },
    {
      key: 'id',
      header: 'Actions',
      className: 'text-right',
      render: (supplier) => (
        <div className="flex items-center justify-end space-x-1">
          <button
            type="button"
            onClick={() => setDetailSupplier(supplier)}
            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
            title="View Details"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleOpenEditModal(supplier)}
            className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
            title="Edit Supplier"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setSupplierToDelete(supplier);
              setForceDelete(false);
              setDeleteWarning(null);
            }}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
            title="Delete Supplier"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl border border-indigo-100">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Suppliers</h1>
              <p className="text-sm text-slate-500">
                Manage vendor profiles, purchase orders, and accounts payable
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={() => {
              fetchSuppliers();
              fetchAllSuppliers();
            }}
            disabled={isLoading}
            className="inline-flex items-center space-x-2 px-3.5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition shadow-xs disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-indigo-600' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="inline-flex items-center space-x-2 px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 shadow-sm shadow-indigo-600/30 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Supplier</span>
          </button>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Suppliers */}
        <div className="p-4.5 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Suppliers
            </span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{metrics.total}</div>
          <div className="mt-1 flex items-center space-x-2 text-xs text-slate-500">
            <span className="text-emerald-600 font-medium">{metrics.active} active</span>
            <span>•</span>
            <span className="text-slate-400">{metrics.inactive} inactive</span>
          </div>
        </div>

        {/* Total Accounts Payable */}
        <div className="p-4.5 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Accounts Payable
            </span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-800">
            {formatCurrency(metrics.totalOutstanding)}
          </div>
          <p className="mt-1 text-xs text-slate-500">Total pending payments owed to vendors</p>
        </div>

        {/* Total Purchases Billed */}
        <div className="p-4.5 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Procurement
            </span>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {formatCurrency(metrics.totalPurchases)}
          </div>
          <p className="mt-1 text-xs text-slate-500">Cumulative invoiced purchase volume</p>
        </div>

        {/* Active Ratio */}
        <div className="p-4.5 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Vendor Rate
            </span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {metrics.total > 0 ? Math.round((metrics.active / metrics.total) * 100) : 0}%
          </div>
          <p className="mt-1 text-xs text-slate-500">Engaged operational suppliers</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <FilterBar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(0);
        }}
        searchPlaceholder="Search supplier by name, company, phone, email, or GSTIN..."
        hasActiveFilters={hasActiveFilters}
        onReset={handleResetFilters}
      >
        {/* Status Dropdown */}
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(0);
          }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
        >
          <option value="">All Statuses</option>
          <option value="true">Active Only</option>
          <option value="false">Inactive Only</option>
        </select>
      </FilterBar>

      {/* Content Section */}
      {errorMessage ? (
        <ErrorState
          title="Failed to Load Suppliers"
          message={errorMessage}
          onRetry={fetchSuppliers}
        />
      ) : !isLoading && supplierPage && supplierPage.content.length === 0 ? (
        <EmptyState
          title={hasActiveFilters ? 'No Matching Suppliers' : 'No Suppliers Registered Yet'}
          description={
            hasActiveFilters
              ? 'Try adjusting your search criteria or resetting filters.'
              : 'Add your first supplier account to begin creating purchase orders and tracking payables.'
          }
          icon={<Truck className="w-10 h-10 stroke-[1.5]" />}
          actionLabel={hasActiveFilters ? 'Reset Filters' : 'Add First Supplier'}
          onAction={hasActiveFilters ? handleResetFilters : handleOpenCreateModal}
        />
      ) : (
        <div className="space-y-4">
          <Table<Supplier>
            columns={columns}
            data={supplierPage ? supplierPage.content : []}
            keyExtractor={(supplier) => supplier.id}
            sortBy={sortBy}
            sortDirection={sortDirection}
            onSort={handleSort}
            isLoading={isLoading}
          />

          {supplierPage && (
            <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
              <Pagination
                currentPage={supplierPage.number}
                totalPages={supplierPage.totalPages}
                pageSize={pageSize}
                totalElements={supplierPage.totalElements}
                onPageChange={(p) => setPage(p)}
                onPageSizeChange={(sz) => {
                  setPageSize(sz);
                  setPage(0);
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Supplier Modal (Create / Edit) */}
      <SupplierModal
        isOpen={isModalOpen}
        supplier={editingSupplier}
        onClose={() => setIsModalOpen(false)}
        onSaved={handleSupplierSaved}
      />

      {/* Supplier Detail Modal */}
      <SupplierDetailModal
        isOpen={Boolean(detailSupplier)}
        supplier={detailSupplier}
        onClose={() => setDetailSupplier(null)}
        onEdit={(supp) => {
          setDetailSupplier(null);
          handleOpenEditModal(supp);
        }}
        onDelete={(supp) => {
          setDetailSupplier(null);
          setSupplierToDelete(supp);
          setForceDelete(false);
          setDeleteWarning(null);
        }}
      />

      {/* Delete / Deactivate Supplier Modal */}
      {supplierToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all duration-200">
            <div className="p-6 space-y-4">
              <div className="flex items-center space-x-3">
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-100 text-rose-600">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Delete Supplier Account</h3>
                  <p className="text-xs text-slate-500">
                    Supplier: <span className="font-semibold text-slate-700">{supplierToDelete.name}</span>{' '}
                    (#{supplierToDelete.id})
                  </p>
                </div>
              </div>

              {deleteWarning && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                    <span>Transaction History Warning</span>
                  </div>
                  <p>{deleteWarning}</p>
                </div>
              )}

              <p className="text-sm text-slate-600">
                Are you sure you want to permanently delete this supplier? If this supplier has
                purchase orders, purchase returns, or payment transactions, standard deletion will
                be prevented to preserve financial audit logs.
              </p>

              {/* Force Delete Confirmation Checkbox */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <label className="flex items-start space-x-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={forceDelete}
                    onChange={(e) => setForceDelete(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                  />
                  <span className="text-xs text-slate-700">
                    <strong className="text-rose-600">Force permanent delete:</strong> Cascade delete
                    this supplier along with all related purchase orders, returns, payments, and stock
                    movements. <span className="font-semibold">This action cannot be undone.</span>
                  </span>
                </label>
              </div>

              {/* Modal Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSupplierToDelete(null);
                    setForceDelete(false);
                    setDeleteWarning(null);
                  }}
                  disabled={isDeleting}
                  className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleDeactivateInstead}
                  disabled={isDeleting}
                  className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl hover:bg-amber-100 transition"
                >
                  Deactivate Instead
                </button>

                <button
                  type="button"
                  onClick={() => handleDeleteSupplier()}
                  disabled={isDeleting}
                  className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-white bg-rose-600 rounded-xl hover:bg-rose-700 shadow-sm shadow-rose-600/30 transition flex items-center justify-center space-x-1.5"
                >
                  {isDeleting && (
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  )}
                  <span>{forceDelete ? 'Force Delete All' : 'Confirm Delete'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupplierList;
