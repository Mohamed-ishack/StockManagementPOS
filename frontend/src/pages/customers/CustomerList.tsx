import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Users,
  Plus,
  RefreshCw,
  CheckCircle2,
  Edit2,
  Trash2,
  Eye,
  DollarSign,
  TrendingUp,
  CreditCard,
  AlertTriangle,
  Phone,
  Mail,
  MapPin,
} from 'lucide-react';
import customerService from '../../services/customerService';
import type { Customer, CustomerFilterParams, PageResponse } from '../../types';
import { Table, type Column } from '../../components/common/Table';
import Pagination from '../../components/common/Pagination';
import FilterBar from '../../components/common/FilterBar';
import Badge from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils';
import CustomerModal from './CustomerModal';
import CustomerDetailModal from './CustomerDetailModal';

export const CustomerList: React.FC = () => {
  const { success, error: toastError } = useToast();

  // Data states
  const [customerPage, setCustomerPage] = useState<PageResponse<Customer> | null>(null);
  const [allCustomers, setAllCustomers] = useState<Customer[]>([]);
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
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  const [detailCustomer, setDetailCustomer] = useState<Customer | null>(null);
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);
  const [forceDelete, setForceDelete] = useState<boolean>(false);
  const [deleteWarning, setDeleteWarning] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Fetch full customer directory for metrics
  const fetchAllCustomers = useCallback(async () => {
    try {
      const data = await customerService.getAllCustomers();
      setAllCustomers(data);
    } catch (err) {
      console.error('Failed to load full customer catalog', err);
    }
  }, []);

  // Fetch paginated customers for the table
  const fetchCustomers = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const params: CustomerFilterParams = {
        page,
        size: pageSize,
        sort: `${sortBy},${sortDirection}`,
      };

      if (search.trim()) params.search = search.trim();
      if (statusFilter !== '') params.active = statusFilter === 'true';

      const data = await customerService.getCustomers(params);
      setCustomerPage(data);
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        'Failed to load customers. Please check server connectivity.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, sortBy, sortDirection, search, statusFilter]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  useEffect(() => {
    fetchAllCustomers();
  }, [fetchAllCustomers]);

  // Calculate overview metrics
  const metrics = useMemo(() => {
    const total = allCustomers.length;
    const active = allCustomers.filter((c) => c.active).length;
    const totalOutstanding = allCustomers.reduce(
      (acc, c) => acc + (c.currentBalance > 0 ? c.currentBalance : 0),
      0
    );
    const totalSales = allCustomers.reduce((acc, c) => acc + (c.totalSales || 0), 0);
    const totalCreditLimit = allCustomers.reduce((acc, c) => acc + (c.creditLimit || 0), 0);

    return {
      total,
      active,
      inactive: total - active,
      totalOutstanding,
      totalSales,
      totalCreditLimit,
    };
  }, [allCustomers]);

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

  // Toggle customer status inline
  const handleToggleStatus = async (customer: Customer) => {
    const newStatus = !customer.active;
    try {
      const updated = await customerService.toggleStatus(customer.id, newStatus);
      success(
        `Customer "${updated.name}" is now ${updated.active ? 'active' : 'inactive'}.`
      );
      fetchCustomers();
      fetchAllCustomers();
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message || 'Failed to update customer status';
      toastError(msg);
    }
  };

  // Delete customer handler (supports standard and force delete)
  const handleDeleteCustomer = async (forceParam?: boolean) => {
    if (!customerToDelete) return;
    const isForce = forceParam !== undefined ? forceParam : forceDelete;
    setIsDeleting(true);
    setDeleteWarning(null);
    try {
      const result = await customerService.deleteCustomer(customerToDelete.id, isForce);
      success(result.message);
      setCustomerToDelete(null);
      setForceDelete(false);
      setDeleteWarning(null);
      fetchCustomers();
      fetchAllCustomers();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to delete customer';
      setDeleteWarning(msg);
      if (!isForce) {
        setForceDelete(true);
      }
      toastError(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  // Deactivate customer instead handler
  const handleDeactivateInstead = async () => {
    if (!customerToDelete) return;
    setIsDeleting(true);
    try {
      await customerService.toggleStatus(customerToDelete.id, false);
      success(`Customer "${customerToDelete.name}" deactivated successfully.`);
      setCustomerToDelete(null);
      setForceDelete(false);
      setDeleteWarning(null);
      fetchCustomers();
      fetchAllCustomers();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to deactivate customer';
      toastError(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  // Open modal for new customer
  const handleOpenCreateModal = () => {
    setEditingCustomer(null);
    setIsModalOpen(true);
  };

  // Open modal for editing
  const handleOpenEditModal = (customer: Customer) => {
    setEditingCustomer(customer);
    setIsModalOpen(true);
  };

  const handleCustomerSaved = () => {
    fetchCustomers();
    fetchAllCustomers();
  };

  // Table columns definition
  const columns: Column<Customer>[] = [
    {
      key: 'name',
      header: 'Customer',
      sortable: true,
      render: (customer) => {
        const initials = customer.name
          .split(' ')
          .map((n) => n[0])
          .slice(0, 2)
          .join('')
          .toUpperCase();

        return (
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-bold text-xs shadow-xs flex-shrink-0">
              {initials || <Users className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDetailCustomer(customer)}
                  className="font-bold text-slate-900 hover:text-indigo-600 transition truncate text-left"
                >
                  {customer.name}
                </button>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500 font-mono mt-0.5">
                <span>#{customer.id}</span>
                {customer.gstNumber && (
                  <span className="bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded font-sans text-[10px]">
                    GST: {customer.gstNumber}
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
      header: 'Contact Info',
      render: (customer) => (
        <div className="space-y-1 text-xs">
          <div className="flex items-center text-slate-700 font-medium">
            <Phone className="w-3.5 h-3.5 text-slate-400 mr-1.5 flex-shrink-0" />
            <a href={`tel:${customer.phone}`} className="hover:text-indigo-600">
              {customer.phone}
            </a>
          </div>
          {customer.email && (
            <div className="flex items-center text-slate-500 truncate max-w-[180px]">
              <Mail className="w-3.5 h-3.5 text-slate-400 mr-1.5 flex-shrink-0" />
              <a
                href={`mailto:${customer.email}`}
                className="hover:text-indigo-600 truncate"
              >
                {customer.email}
              </a>
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'city',
      header: 'Location',
      render: (customer) => (
        <div className="text-xs text-slate-600">
          {customer.city || customer.state ? (
            <div className="flex items-center">
              <MapPin className="w-3.5 h-3.5 text-slate-400 mr-1 flex-shrink-0" />
              <span>
                {[customer.city, customer.state].filter(Boolean).join(', ')}
              </span>
            </div>
          ) : (
            <span className="text-slate-400 italic">Not set</span>
          )}
        </div>
      ),
    },
    {
      key: 'saleCount',
      header: 'Orders',
      align: 'center',
      sortable: true,
      render: (customer) => (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700">
          {customer.saleCount ?? 0}
        </span>
      ),
    },
    {
      key: 'totalSales',
      header: 'Billed Sales',
      align: 'right',
      render: (customer) => (
        <span className="font-semibold text-slate-800 text-xs">
          {formatCurrency(customer.totalSales ?? 0)}
        </span>
      ),
    },
    {
      key: 'currentBalance',
      header: 'Outstanding Balance',
      align: 'right',
      render: (customer) => {
        const bal = customer.currentBalance ?? 0;
        const limit = customer.creditLimit ?? 0;
        const isExceeded = limit > 0 && bal > limit;

        return (
          <div className="text-right">
            <span
              className={`font-bold text-xs ${
                bal > 0 ? 'text-amber-800' : 'text-emerald-700'
              }`}
            >
              {formatCurrency(bal)}
            </span>
            {isExceeded && (
              <div className="flex items-center justify-end text-[10px] text-rose-600 font-medium mt-0.5">
                <AlertTriangle className="w-3 h-3 mr-0.5" /> Exceeds Limit
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: 'active',
      header: 'Status',
      align: 'center',
      render: (customer) => (
        <button
          type="button"
          onClick={() => handleToggleStatus(customer)}
          className="focus:outline-none group inline-flex items-center"
          title={`Click to ${customer.active ? 'deactivate' : 'activate'}`}
        >
          <Badge
            variant={customer.active ? 'success' : 'neutral'}
            size="sm"
          >
            <span className="flex items-center gap-1">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  customer.active ? 'bg-emerald-500' : 'bg-slate-400'
                }`}
              />
              {customer.active ? 'Active' : 'Inactive'}
            </span>
          </Badge>
        </button>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (customer) => (
        <div className="flex items-center justify-end space-x-1">
          <button
            type="button"
            onClick={() => setDetailCustomer(customer)}
            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
            title="View Details & Sales History"
            aria-label={`View details for ${customer.name}`}
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleOpenEditModal(customer)}
            className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
            title="Edit Customer"
            aria-label={`Edit ${customer.name}`}
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setCustomerToDelete(customer)}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
            title="Delete / Deactivate"
            aria-label={`Delete ${customer.name}`}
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-100">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Customer Management</h1>
              <p className="text-xs text-slate-500">
                Directory of client accounts, credit limits, receivables, and purchase records
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={() => {
              fetchCustomers();
              fetchAllCustomers();
            }}
            disabled={isLoading}
            className="inline-flex items-center space-x-1.5 px-3 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:text-slate-900 transition shadow-2xs disabled:opacity-60"
            title="Refresh list"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="inline-flex items-center space-x-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 transition shadow-sm shadow-indigo-200"
          >
            <Plus className="w-4 h-4" />
            <span>Add Customer</span>
          </button>
        </div>
      </div>

      {/* KPI Overview Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Customers */}
        <div className="bg-white p-4.5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Directory</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{metrics.total}</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Registered clients</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
            <Users className="w-5 h-5" />
          </div>
        </div>

        {/* Active Accounts */}
        <div className="bg-white p-4.5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Active Accounts</p>
            <h3 className="text-2xl font-bold text-emerald-600 mt-1">{metrics.active}</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {metrics.total > 0
                ? `${Math.round((metrics.active / metrics.total) * 100)}% active rate`
                : 'No clients yet'}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Outstanding Receivables */}
        <div className="bg-white p-4.5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Receivables</p>
            <h3 className="text-xl font-bold text-amber-700 mt-1">
              {formatCurrency(metrics.totalOutstanding)}
            </h3>
            <p className="text-[11px] text-amber-600/80 mt-0.5">Pending collections</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        {/* Total Sales Generated */}
        <div className="bg-white p-4.5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Billed Revenue</p>
            <h3 className="text-xl font-bold text-slate-900 mt-1">
              {formatCurrency(metrics.totalSales)}
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Gross invoiced volume</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        {/* Credit Limit Assigned */}
        <div className="bg-white p-4.5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Credit Extended</p>
            <h3 className="text-xl font-bold text-indigo-700 mt-1">
              {formatCurrency(metrics.totalCreditLimit)}
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Approved credit limit</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
            <CreditCard className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <FilterBar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(0);
        }}
        searchPlaceholder="Search customer by name, phone, email, or GSTIN..."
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

      {/* Main Content Area */}
      {errorMessage ? (
        <ErrorState
          title="Failed to Load Customers"
          message={errorMessage}
          onRetry={fetchCustomers}
        />
      ) : !isLoading && customerPage && customerPage.content.length === 0 ? (
        <EmptyState
          title={hasActiveFilters ? 'No Matching Customers' : 'No Customers Registered Yet'}
          description={
            hasActiveFilters
              ? 'Try adjusting your search criteria or resetting filters.'
              : 'Add your first customer account to begin creating sales invoices and tracking receivables.'
          }
          icon={<Users className="w-10 h-10 stroke-[1.5]" />}
          actionLabel={hasActiveFilters ? 'Reset Filters' : 'Add First Customer'}
          onAction={hasActiveFilters ? handleResetFilters : handleOpenCreateModal}
        />
      ) : (
        <div className="space-y-4">
          <Table<Customer>
            columns={columns}
            data={customerPage ? customerPage.content : []}
            keyExtractor={(customer) => customer.id}
            sortBy={sortBy}
            sortDirection={sortDirection}
            onSort={handleSort}
            isLoading={isLoading}
          />

          {customerPage && customerPage.totalPages > 1 && (
            <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
              <Pagination
                currentPage={customerPage.number}
                totalPages={customerPage.totalPages}
                totalElements={customerPage.totalElements}
                pageSize={pageSize}
                onPageChange={(newPage) => setPage(newPage)}
                onPageSizeChange={(newSize) => {
                  setPageSize(newSize);
                  setPage(0);
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <CustomerModal
        isOpen={isModalOpen}
        customer={editingCustomer}
        onClose={() => setIsModalOpen(false)}
        onSaved={handleCustomerSaved}
      />

      <CustomerDetailModal
        isOpen={Boolean(detailCustomer)}
        customer={detailCustomer}
        onClose={() => setDetailCustomer(null)}
        onEdit={(customer) => {
          setDetailCustomer(null);
          handleOpenEditModal(customer);
        }}
        onDelete={(customer) => {
          setDetailCustomer(null);
          setCustomerToDelete(customer);
          setForceDelete(false);
          setDeleteWarning(null);
        }}
      />

      {/* Delete Customer Modal */}
      {customerToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-lg p-6 bg-white rounded-2xl shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-3 bg-rose-100 text-rose-600 rounded-xl shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-bold text-slate-900">Delete Customer Account</h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  Permanently remove this customer record and profile from the database.
                </p>
              </div>
            </div>

            {/* Customer Summary Card */}
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/70 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900 truncate">{customerToDelete.name}</span>
                <Badge variant={customerToDelete.active ? 'success' : 'neutral'} size="sm">
                  {customerToDelete.active ? 'Active' : 'Inactive'}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-mono">
                <span>Phone: {customerToDelete.phone}</span>
                <span>Orders: {customerToDelete.saleCount ?? 0}</span>
                <span>Billed: {formatCurrency(customerToDelete.totalSales ?? 0)}</span>
                <span>Balance: {formatCurrency(customerToDelete.currentBalance ?? 0)}</span>
              </div>
            </div>

            {/* Warning or Error Notification */}
            {deleteWarning || (customerToDelete.saleCount || 0) > 0 ? (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 space-y-2">
                <div className="flex items-center gap-2 font-semibold">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>Historical Sales & Invoices Detected</span>
                </div>
                <p>
                  {deleteWarning ||
                    `This customer has ${customerToDelete.saleCount} associated order(s) and historical transactions.`}
                </p>
                <p className="text-slate-600">
                  Enable <strong>Force Delete</strong> below to permanently delete the customer along with all historical invoices and payments, or choose <strong>Deactivate Instead</strong> to preserve financial records.
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-600">
                Are you sure you want to permanently delete customer <strong>"{customerToDelete.name}"</strong>? This action cannot be undone.
              </p>
            )}

            {/* Force delete option */}
            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100/70 cursor-pointer transition">
              <input
                type="checkbox"
                checked={forceDelete}
                onChange={(e) => setForceDelete(e.target.checked)}
                className="mt-0.5 rounded text-rose-600 focus:ring-rose-500 h-4 w-4 border-slate-300"
              />
              <div className="text-xs">
                <span className="font-semibold text-slate-800 block">
                  Force Delete (cascade delete all associated sales, returns, and payments)
                </span>
                <span className="text-slate-500 block mt-0.5">
                  Check this if this customer has historical transaction records and you want to completely and permanently erase everything.
                </span>
              </div>
            </label>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-2">
              <div>
                {customerToDelete.active && (
                  <button
                    type="button"
                    onClick={handleDeactivateInstead}
                    disabled={isDeleting}
                    className="px-3.5 py-2 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl transition disabled:opacity-50"
                  >
                    Deactivate Instead
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCustomerToDelete(null);
                    setForceDelete(false);
                    setDeleteWarning(null);
                  }}
                  disabled={isDeleting}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCustomer()}
                  disabled={isDeleting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-xs transition disabled:opacity-50"
                >
                  {isDeleting && (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  )}
                  <span>{forceDelete ? 'Force Delete Permanently' : 'Delete Customer'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerList;
