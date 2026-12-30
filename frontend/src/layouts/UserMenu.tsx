import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, LogOut, Shield, ChevronDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const UserMenu: React.FC = () => {
  const { user, logout } = useAuth();
  const { info } = useToast();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    info('Logged out successfully');
    navigate('/login');
  };

  const displayName = user?.firstName && user?.lastName
    ? `${user.firstName} ${user.lastName}`
    : user?.username || 'User';

  const primaryRole = user?.roles?.[0] || 'STAFF';

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-3 p-1.5 rounded-xl hover:bg-slate-100 transition focus:outline-hidden"
      >
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 font-bold text-xs">
          {displayName.charAt(0).toUpperCase()}
        </div>
        <div className="hidden md:flex flex-col text-left">
          <span className="text-xs font-semibold text-slate-800 leading-tight">{displayName}</span>
          <span className="text-[10px] text-slate-400 font-medium">{primaryRole}</span>
        </div>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 p-1.5 bg-white rounded-2xl shadow-xl border border-slate-100 z-50 animate-fade-in">
          <div className="px-3 py-2 border-b border-slate-100 mb-1">
            <p className="text-xs font-semibold text-slate-800">{displayName}</p>
            <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
            <div className="flex items-center space-x-1 mt-1.5">
              <Shield className="w-3 h-3 text-indigo-600" />
              <span className="text-[10px] font-semibold text-indigo-600 uppercase">{primaryRole}</span>
            </div>
          </div>

          <button
            onClick={() => {
              setIsOpen(false);
              navigate('/settings');
            }}
            className="flex items-center w-full space-x-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition"
          >
            <User className="w-4 h-4 text-slate-400" />
            <span>Profile & Settings</span>
          </button>

          <button
            onClick={handleLogout}
            className="flex items-center w-full space-x-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition mt-0.5"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      )}
    </div>
  );
};
