import React, { useState, useEffect, useCallback } from 'react';
import {
  UserCog,
  Plus,
  RefreshCw,
  CheckCircle2,
  Edit2,
  Trash2,
  Eye,
  Shield,
  KeyRound,
  Users,
  ShieldAlert,
  Phone,
  Mail,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import userService from '../../services/userService';
import type { User, UserFilterParams, UserMetrics, RoleDetail, PageResponse } from '../../types';
import { Table, type Column } from '../../components/common/Table';
import Pagination from '../../components/common/Pagination';
import FilterBar from '../../components/common/FilterBar';
import Badge from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils';
import UserModal from './UserModal';
import ResetPasswordModal from './ResetPasswordModal';
import UserDetailModal from './UserDetailModal';

export const UserList: React.FC = () => {
  const { user: currentUser } = useAuth();
  const { success, error: toastError } = useToast();

  // Data states
  const [userPage, setUserPage] = useState<PageResponse<User> | null>(null);
  const [metrics, setMetrics] = useState<UserMetrics | null>(null);
  const [availableRoles, setAvailableRoles] = useState<RoleDetail[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters & Pagination
  const [search, setSearch] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('username');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(10);

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [resetPasswordUser, setResetPasswordUser] = useState<User | null>(null);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Fetch roles list for forms and filters
  const fetchRoles = useCallback(async () => {
    try {
      const roles = await userService.getRoles();
      setAvailableRoles(roles);
    } catch (err) {
      console.error('Failed to load system roles', err);
    }
  }, []);

  // Fetch KPI metrics
  const fetchMetrics = useCallback(async () => {
    try {
      const data = await userService.getUserMetrics();
      setMetrics(data);
    } catch (err) {
      console.error('Failed to load user metrics', err);
    }
  }, []);

  // Fetch paginated users
  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const params: UserFilterParams = {
        page,
        size: pageSize,
        sort: `${sortBy},${sortDirection}`,
      };

      if (search.trim()) params.search = search.trim();
      if (statusFilter !== '') params.active = statusFilter === 'true';
      if (roleFilter !== '') params.role = roleFilter;

      const data = await userService.getUsers(params);
      setUserPage(data);
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        'Failed to load users. Please check server connectivity.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, sortBy, sortDirection, search, statusFilter, roleFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    fetchRoles();
    fetchMetrics();
  }, [fetchRoles, fetchMetrics]);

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
    setRoleFilter('');
    setStatusFilter('');
    setSortBy('username');
    setSortDirection('asc');
    setPage(0);
  };

  const hasActiveFilters = Boolean(search || statusFilter !== '' || roleFilter !== '');

  // Toggle user active status
  const handleToggleStatus = async (user: User) => {
    if (user.superAdmin || user.username === 'admin') {
      toastError('The Super Administrator account cannot be deactivated.');
      return;
    }
    if (currentUser && currentUser.id === user.id) {
      toastError('You cannot deactivate your own account.');
      return;
    }

    const newStatus = !user.active;
    try {
      const updated = await userService.toggleStatus(user.id, newStatus);
      success(`User @${updated.username} is now ${updated.active ? 'active' : 'inactive'}.`);
      fetchUsers();
      fetchMetrics();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to update user status';
      toastError(msg);
    }
  };

  // Delete user handler
  const handleDeleteUser = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      const res = await userService.deleteUser(userToDelete.id);
      success(res.message);
      setUserToDelete(null);
      fetchUsers();
      fetchMetrics();
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        'Failed to delete user account. Please check server logs.';
      setDeleteError(msg);
      toastError(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  // Helper for role styling
  const renderRoleBadge = (roleName: string) => {
    const normalized = roleName.replace('ROLE_', '');
    switch (normalized) {
      case 'ADMIN':
        return (
          <span
            key={roleName}
            className="px-2 py-0.5 text-[11px] font-bold rounded-md bg-purple-50 text-purple-700 border border-purple-200"
          >
            Admin
          </span>
        );
      case 'MANAGER':
        return (
          <span
            key={roleName}
            className="px-2 py-0.5 text-[11px] font-bold rounded-md bg-blue-50 text-blue-700 border border-blue-200"
          >
            Manager
          </span>
        );
      case 'STAFF':
        return (
          <span
            key={roleName}
            className="px-2 py-0.5 text-[11px] font-bold rounded-md bg-teal-50 text-teal-700 border border-teal-200"
          >
            Staff
          </span>
        );
      case 'CASHIER':
        return (
          <span
            key={roleName}
            className="px-2 py-0.5 text-[11px] font-bold rounded-md bg-amber-50 text-amber-800 border border-amber-200"
          >
            Cashier
          </span>
        );
      default:
        return (
          <span
            key={roleName}
            className="px-2 py-0.5 text-[11px] font-medium rounded-md bg-slate-100 text-slate-700 border border-slate-200"
          >
            {normalized}
          </span>
        );
    }
  };

  // Table columns definition
  const columns: Column<User>[] = [
    {
      key: 'username',
      header: 'Staff Member',
      sortable: true,
      render: (u) => {
        const initials = `${(u.firstName || '')[0] || ''}${(u.lastName || '')[0] || ''}`.toUpperCase();
        return (
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 text-white flex items-center justify-center font-bold text-xs shadow-xs flex-shrink-0">
              {initials || <UserCog className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDetailUser(u)}
                  className="font-bold text-slate-900 hover:text-indigo-600 transition truncate text-left"
                >
                  {u.firstName} {u.lastName}
                </button>
                {u.superAdmin && (
                  <span
                    title="Super Administrator"
                    className="p-0.5 rounded-full bg-purple-100 text-purple-700"
                  >
                    <Sparkles className="w-3 h-3" />
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500 font-mono mt-0.5">
                <span>@{u.username}</span>
                {currentUser && currentUser.id === u.id && (
                  <span className="text-[10px] font-sans font-medium text-emerald-600 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                    You
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'email',
      header: 'Contact Details',
      sortable: true,
      render: (u) => (
        <div className="space-y-1 text-xs">
          <div className="flex items-center text-slate-700 font-medium space-x-1.5">
            <Mail className="w-3.5 h-3.5 text-slate-400" />
            <a href={`mailto:${u.email}`} className="hover:text-indigo-600 truncate max-w-[170px]">
              {u.email}
            </a>
          </div>
          {u.phoneNumber && (
            <div className="flex items-center text-slate-500 space-x-1.5">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              <a href={`tel:${u.phoneNumber}`} className="hover:text-indigo-600">
                {u.phoneNumber}
              </a>
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'roles',
      header: 'Assigned Roles',
      render: (u) => (
        <div className="flex flex-wrap gap-1 max-w-[220px]">
          {u.roles.map((r) => renderRoleBadge(r))}
        </div>
      ),
    },
    {
      key: 'active',
      header: 'Status',
      sortable: true,
      className: 'text-center',
      render: (u) => {
        const isSelfOrSuper = Boolean(u.superAdmin || (currentUser && currentUser.id === u.id));
        return (
          <div className="flex items-center justify-center space-x-2">
            <Badge variant={u.active ? 'success' : 'neutral'} size="sm">
              {u.active ? 'Active' : 'Inactive'}
            </Badge>
            {!isSelfOrSuper && (
              <button
                type="button"
                onClick={() => handleToggleStatus(u)}
                title={u.active ? 'Click to deactivate' : 'Click to activate'}
                className="p-1 text-slate-400 hover:text-slate-600 rounded transition"
              >
                <div
                  className={`w-2.5 h-2.5 rounded-full ${
                    u.active ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                />
              </button>
            )}
          </div>
        );
      },
    },
    {
      key: 'createdAt',
      header: 'Created Date',
      sortable: true,
      render: (u) => (
        <span className="text-xs text-slate-500">
          {u.createdAt ? formatDate(u.createdAt) : '—'}
        </span>
      ),
    },
    {
      key: 'id',
      header: 'Actions',
      className: 'text-right',
      render: (u) => {
        const isProtected = Boolean(u.superAdmin || (currentUser && currentUser.id === u.id));
        return (
          <div className="flex items-center justify-end space-x-1">
            <button
              type="button"
              onClick={() => setDetailUser(u)}
              className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
              title="View Profile"
            >
              <Eye className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingUser(u);
                setIsModalOpen(true);
              }}
              className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
              title="Edit User"
            >
              <Edit2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setResetPasswordUser(u)}
              className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
              title="Reset Password"
            >
              <KeyRound className="w-4 h-4" />
            </button>
            {isProtected ? (
              <span
                title={
                  u.superAdmin
                    ? 'Super Administrator account is protected and cannot be deleted'
                    : 'You cannot delete your own logged-in account'
                }
                className="p-1.5 text-slate-300 cursor-not-allowed inline-flex items-center"
              >
                <Trash2 className="w-4 h-4 opacity-40" />
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setDeleteError(null);
                  setUserToDelete(u);
                }}
                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                title="Delete Account"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl border border-indigo-100">
              <UserCog className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">User Management</h1>
              <p className="text-sm text-slate-500">
                Staff accounts, system access credentials, and role permissions
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={() => {
              fetchUsers();
              fetchMetrics();
            }}
            disabled={isLoading}
            className="inline-flex items-center space-x-2 px-3.5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition shadow-xs disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-indigo-600' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingUser(null);
              setIsModalOpen(true);
            }}
            className="inline-flex items-center space-x-2 px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 shadow-sm shadow-indigo-600/30 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Staff User</span>
          </button>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Staff Accounts */}
        <div className="p-4.5 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Staff Accounts
            </span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {metrics ? metrics.total : '—'}
          </div>
          <div className="mt-1 flex items-center space-x-2 text-xs text-slate-500">
            <span className="text-emerald-600 font-medium">
              {metrics ? metrics.active : 0} active
            </span>
            <span>•</span>
            <span className="text-slate-400">{metrics ? metrics.inactive : 0} inactive</span>
          </div>
        </div>

        {/* Active Ratio */}
        <div className="p-4.5 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Access Rate
            </span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {metrics && metrics.total > 0
              ? Math.round((metrics.active / metrics.total) * 100)
              : 0}
            %
          </div>
          <p className="mt-1 text-xs text-slate-500">Active authenticated staff members</p>
        </div>

        {/* Elevated Accounts */}
        <div className="p-4.5 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Elevated Roles
            </span>
            <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
              <Shield className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-purple-800">
            {metrics ? metrics.admins + metrics.managers : '—'}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {metrics ? metrics.admins : 0} Admin(s), {metrics ? metrics.managers : 0} Manager(s)
          </p>
        </div>

        {/* Store & Floor Staff */}
        <div className="p-4.5 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Operations & POS Staff
            </span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
              <UserCog className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {metrics ? metrics.staff : '—'}
          </div>
          <p className="mt-1 text-xs text-slate-500">Cashiers & Inventory operators</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <FilterBar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(0);
        }}
        searchPlaceholder="Search staff by name, username, email, phone..."
        hasActiveFilters={hasActiveFilters}
        onReset={handleResetFilters}
      >
        {/* Role Dropdown */}
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(0);
          }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
        >
          <option value="">All Roles</option>
          {availableRoles.map((r) => (
            <option key={r.id} value={r.name}>
              {r.displayName}
            </option>
          ))}
        </select>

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
          title="Failed to Load Users"
          message={errorMessage}
          onRetry={fetchUsers}
        />
      ) : !isLoading && userPage && userPage.content.length === 0 ? (
        <EmptyState
          title={hasActiveFilters ? 'No Matching Staff Accounts' : 'No Staff Accounts Found'}
          description={
            hasActiveFilters
              ? 'Try modifying your search criteria or resetting filters.'
              : 'Add your first staff account to provide access to system modules.'
          }
          icon={<UserCog className="w-10 h-10 stroke-[1.5]" />}
          actionLabel={hasActiveFilters ? 'Reset Filters' : 'Add Staff User'}
          onAction={hasActiveFilters ? handleResetFilters : () => setIsModalOpen(true)}
        />
      ) : (
        <div className="space-y-4">
          <Table<User>
            columns={columns}
            data={userPage ? userPage.content : []}
            keyExtractor={(u) => u.id}
            sortBy={sortBy}
            sortDirection={sortDirection}
            onSort={handleSort}
            isLoading={isLoading}
          />

          {userPage && (
            <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
              <Pagination
                currentPage={userPage.number}
                totalPages={userPage.totalPages}
                pageSize={pageSize}
                totalElements={userPage.totalElements}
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

      {/* User Modal (Create / Edit) */}
      <UserModal
        isOpen={isModalOpen}
        user={editingUser}
        availableRoles={availableRoles}
        onClose={() => setIsModalOpen(false)}
        onSaved={() => {
          fetchUsers();
          fetchMetrics();
        }}
      />

      {/* Reset Password Modal */}
      <ResetPasswordModal
        isOpen={Boolean(resetPasswordUser)}
        user={resetPasswordUser}
        onClose={() => setResetPasswordUser(null)}
        onSuccess={() => {
          fetchUsers();
        }}
      />

      {/* User Detail Modal */}
      <UserDetailModal
        isOpen={Boolean(detailUser)}
        user={detailUser}
        isProtected={Boolean(
          detailUser && (detailUser.superAdmin || (currentUser && currentUser.id === detailUser.id))
        )}
        onClose={() => setDetailUser(null)}
        onEdit={(u) => {
          setDetailUser(null);
          setEditingUser(u);
          setIsModalOpen(true);
        }}
        onResetPassword={(u) => {
          setDetailUser(null);
          setResetPasswordUser(u);
        }}
        onDelete={(u) => {
          setDetailUser(null);
          setDeleteError(null);
          setUserToDelete(u);
        }}
      />

      {/* Delete User Confirmation Modal */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all duration-200">
            <div className="p-6 space-y-4">
              <div className="flex items-center space-x-3">
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-100 text-rose-600">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Delete Staff Account</h3>
                  <p className="text-xs text-slate-500">
                    Account: <span className="font-semibold text-slate-700">@{userToDelete.username}</span> ({userToDelete.firstName} {userToDelete.lastName})
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-600">
                Are you sure you want to permanently delete this user account? The user will immediately lose access to the system. This action is permanently audited and cannot be undone.
              </p>

              {deleteError && (
                <div className="flex items-start space-x-2.5 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-500" />
                  <span>{deleteError}</span>
                </div>
              )}

              <div className="flex items-center justify-end space-x-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setUserToDelete(null);
                    setDeleteError(null);
                  }}
                  disabled={isDeleting}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeleteUser}
                  disabled={isDeleting}
                  className="px-4.5 py-2 text-xs font-semibold text-white bg-rose-600 rounded-xl hover:bg-rose-700 shadow-sm shadow-rose-600/30 transition flex items-center space-x-1.5 disabled:opacity-50"
                >
                  {isDeleting && (
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  )}
                  <span>Confirm Delete</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserList;
