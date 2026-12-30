import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Layers,
  Award,
  Scale,
  Users,
  Truck,
  ShoppingCart,
  Receipt,
  Boxes,
  RotateCcw,
  Wallet,
  CreditCard,
  BarChart3,
  UserCog,
  Settings,
  Store,
  CalendarCheck2,
  Clock,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  roles?: string[];
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { hasRole } = useAuth();

  const navItems: NavItem[] = [
    { label: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { label: 'Products', path: '/products', icon: <Package className="w-5 h-5" /> },
    { label: 'Categories', path: '/categories', icon: <Layers className="w-5 h-5" /> },
    { label: 'Brands', path: '/brands', icon: <Award className="w-5 h-5" /> },
    { label: 'Units', path: '/units', icon: <Scale className="w-5 h-5" /> },
    { label: 'Stock Inventory', path: '/stock', icon: <Boxes className="w-5 h-5" /> },
    { label: 'POS Billing', path: '/pos', icon: <Store className="w-5 h-5" /> },
    { label: 'Sales History', path: '/sales', icon: <Receipt className="w-5 h-5" /> },
    { label: 'Purchases', path: '/purchases', icon: <ShoppingCart className="w-5 h-5" />, roles: ['ADMIN', 'MANAGER'] },
    { label: 'Returns', path: '/returns', icon: <RotateCcw className="w-5 h-5" /> },
    { label: 'Customers', path: '/customers', icon: <Users className="w-5 h-5" /> },
    { label: 'Suppliers', path: '/suppliers', icon: <Truck className="w-5 h-5" />, roles: ['ADMIN', 'MANAGER'] },
    { label: 'Payments', path: '/payments', icon: <CreditCard className="w-5 h-5" /> },
    { label: 'Expenses', path: '/expenses', icon: <Wallet className="w-5 h-5" />, roles: ['ADMIN', 'MANAGER'] },
    { label: 'Attendance', path: '/attendance', icon: <CalendarCheck2 className="w-5 h-5" />, roles: ['ADMIN', 'MANAGER'] },
    { label: 'My Attendance', path: '/my-attendance', icon: <Clock className="w-5 h-5" /> },
    { label: 'Reports', path: '/reports', icon: <BarChart3 className="w-5 h-5" />, roles: ['ADMIN', 'MANAGER'] },
    { label: 'User Management', path: '/users', icon: <UserCog className="w-5 h-5" />, roles: ['ADMIN'] },
    { label: 'Business Settings', path: '/settings', icon: <Settings className="w-5 h-5" />, roles: ['ADMIN'] },
  ];

  const filteredNavItems = navItems.filter((item) => {
    if (!item.roles) return true;
    return hasRole(item.roles as any);
  });

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col w-64 bg-slate-900 text-slate-300 transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between h-16 px-6 border-b border-slate-800 bg-slate-950/40">
          <div className="flex items-center space-x-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-indigo-600 text-white font-bold text-lg shadow-md shadow-indigo-600/30">
              S
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold tracking-tight text-white uppercase">StockFlow</span>
              <span className="text-[10px] text-indigo-400 font-medium">Enterprise Management</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 rounded-lg hover:bg-slate-800 lg:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation List */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-800">
          {filteredNavItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => {
                if (window.innerWidth < 1024) onClose();
              }}
              className={({ isActive }) =>
                `flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`
              }
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Bottom System Status */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-950/20 text-xs text-slate-400 flex items-center justify-between">
          <span className="flex items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-slate-300 font-medium">System Online</span>
          </span>
          <span className="text-[11px] text-slate-400">v1.0.0</span>
        </div>
      </aside>
    </>
  );
};
