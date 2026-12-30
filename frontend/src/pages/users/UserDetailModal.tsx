import React from 'react';
import {
  X,
  User as UserIcon,
  Mail,
  Phone,
  Shield,
  Calendar,
  Clock,
  Edit2,
  KeyRound,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { User } from '../../types';
import Badge from '../../components/common/Badge';
import { formatDate } from '../../utils';

interface UserDetailModalProps {
  isOpen: boolean;
  user: User | null;
  isProtected?: boolean;
  onClose: () => void;
  onEdit: (user: User) => void;
  onResetPassword: (user: User) => void;
  onDelete?: (user: User) => void;
}

export const UserDetailModal: React.FC<UserDetailModalProps> = ({
  isOpen,
  user,
  isProtected = false,
  onClose,
  onEdit,
  onResetPassword,
  onDelete,
}) => {
  if (!isOpen || !user) return null;

  const initials = `${(user.firstName || '')[0] || ''}${(user.lastName || '')[0] || ''}`.toUpperCase();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center space-x-3.5">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center font-bold text-sm shadow-xs flex-shrink-0">
              {initials || <UserIcon className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  {user.firstName} {user.lastName}
                </h2>
                {user.superAdmin && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700 bg-purple-100/70 border border-purple-200 px-2 py-0.5 rounded-full">
                    <Sparkles className="w-3 h-3 text-purple-600" /> SuperAdmin
                  </span>
                )}
                <Badge variant={user.active ? 'success' : 'neutral'} size="sm">
                  {user.active ? 'Active' : 'Inactive'}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 font-mono">@{user.username} • ID: #{user.id}</p>
            </div>
          </div>

          <div className="flex items-center space-x-1.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(user);
              }}
              className="inline-flex items-center space-x-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-indigo-600 transition"
              title="Edit Profile"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onResetPassword(user);
              }}
              className="inline-flex items-center space-x-1 px-2.5 py-1.5 text-xs font-medium text-amber-700 bg-amber-50/80 border border-amber-200 rounded-lg hover:bg-amber-100 transition"
              title="Reset Password"
            >
              <KeyRound className="w-3.5 h-3.5 text-amber-600" />
              <span>Reset Key</span>
            </button>

            {onDelete && (
              isProtected ? (
                <span
                  title={
                    user.superAdmin
                      ? 'Super Administrator account is protected and cannot be deleted'
                      : 'You cannot delete your own logged-in account'
                  }
                  className="inline-flex items-center space-x-1 px-2.5 py-1.5 text-xs font-medium text-slate-400 bg-slate-100 border border-slate-200 rounded-lg cursor-not-allowed opacity-60"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onDelete(user);
                  }}
                  className="inline-flex items-center space-x-1 px-2.5 py-1.5 text-xs font-medium text-rose-700 bg-rose-50/80 border border-rose-200 rounded-lg hover:bg-rose-100 transition"
                  title="Delete User"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                  <span>Delete</span>
                </button>
              )
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5">
          {/* Contact Information */}
          <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Contact & Credentials
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="flex items-center space-x-2 text-slate-700">
                <Mail className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <span className="truncate">{user.email}</span>
              </div>
              <div className="flex items-center space-x-2 text-slate-700">
                <Phone className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <span>{user.phoneNumber || 'No phone registered'}</span>
              </div>
            </div>
          </div>

          {/* Assigned Roles */}
          <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
            <div className="flex items-center space-x-2">
              <Shield className="w-4 h-4 text-indigo-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Assigned System Roles
              </h3>
            </div>

            <div className="space-y-2">
              {user.roleDetails && user.roleDetails.length > 0 ? (
                user.roleDetails.map((role) => (
                  <div
                    key={role.id}
                    className="flex items-start justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-100"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-800">{role.displayName}</p>
                      <p className="text-[11px] text-slate-500">{role.description || role.name}</p>
                    </div>
                    <span className="text-[10px] font-mono bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-600">
                      {role.name}
                    </span>
                  </div>
                ))
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {user.roles.map((r) => (
                    <span
                      key={r}
                      className="px-2 py-0.5 text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-md"
                    >
                      {r.replace('ROLE_', '')}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Account Timeline */}
          <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
            <div className="flex items-center space-x-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>Created: {user.createdAt ? formatDate(user.createdAt) : '—'}</span>
            </div>
            {user.updatedAt && (
              <div className="flex items-center space-x-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Modified: {formatDate(user.updatedAt)}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDetailModal;
