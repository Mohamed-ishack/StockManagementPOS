import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Store,
  User,
  Users,
  Search,
  CheckCircle2,
  Command,
  X,
  LayoutDashboard,
} from 'lucide-react';
import type { CustomerOption } from '../../types';
import saleService from '../../services/saleService';

interface POSHeaderProps {
  selectedCustomer: CustomerOption | null;
  onSelectCustomer: (customer: CustomerOption | null) => void;
  cashierName: string;
  totalCartItems: number;
}

export const POSHeader: React.FC<POSHeaderProps> = ({
  selectedCustomer,
  onSelectCustomer,
  cashierName,
  totalCartItems,
}) => {
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [isLoadingCustomers, setIsLoadingCustomers] = useState(false);

  useEffect(() => {
    if (isCustomerModalOpen) {
      setIsLoadingCustomers(true);
      saleService
        .getCustomers(customerSearch)
        .then((data) => setCustomers(data))
        .catch((err) => console.error('Failed to load customers', err))
        .finally(() => setIsLoadingCustomers(false));
    }
  }, [isCustomerModalOpen, customerSearch]);

  return (
    <>
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between shadow-2xs sticky top-0 z-20">
        {/* Brand & Mode */}
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-base font-bold text-slate-900 tracking-tight">
                POS Billing
              </h1>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1 animate-pulse" />
                Live Register
              </span>
              {totalCartItems > 0 && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {totalCartItems} {totalCartItems === 1 ? 'item' : 'items'}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 hidden sm:block">
              Fast retail checkout system
            </p>
          </div>
        </div>

        {/* Center: Keyboard Shortcuts Hint */}
        <div className="hidden md:flex items-center space-x-3 text-xs text-slate-500 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200/80">
          <span className="flex items-center gap-1 font-mono text-[11px] text-slate-600">
            <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded shadow-2xs font-semibold text-[10px]">
              <Command className="w-3 h-3 inline pb-0.5" /> K
            </kbd>
            <span>Search</span>
          </span>
          <span className="text-slate-300">•</span>
          <span className="flex items-center gap-1 font-mono text-[11px] text-slate-600">
            <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded shadow-2xs font-semibold text-[10px]">
              Esc
            </kbd>
            <span>Close Modal</span>
          </span>
        </div>

        {/* Right: Customer & Cashier Info */}
        <div className="flex items-center space-x-3">
          {/* Customer Button */}
          <button
            type="button"
            onClick={() => setIsCustomerModalOpen(true)}
            className="flex items-center space-x-2 px-3 py-1.5 rounded-xl text-xs font-medium border border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300 transition text-left"
            title="Click to change customer"
          >
            <User className="w-4 h-4 text-indigo-600 flex-shrink-0" />
            <div className="leading-tight">
              <div className="font-semibold text-slate-800 truncate max-w-[120px] sm:max-w-[160px]">
                {selectedCustomer ? selectedCustomer.name : 'Walk-in Customer'}
              </div>
              <div className="text-[10px] text-slate-400">
                {selectedCustomer ? selectedCustomer.phone : 'Standard Retail'}
              </div>
            </div>
          </button>

          {/* Cashier Badge */}
          <div className="hidden lg:flex items-center space-x-2 pl-3 border-l border-slate-200 text-xs">
            <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 font-semibold flex items-center justify-center text-xs">
              {cashierName.charAt(0).toUpperCase()}
            </div>
            <div className="text-[11px] leading-tight">
              <span className="text-slate-400 block">Cashier</span>
              <span className="font-semibold text-slate-700">{cashierName}</span>
            </div>
          </div>

          {/* Back to Dashboard Link */}
          <Link
            to="/dashboard"
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/70 transition"
            title="Return to Admin Dashboard"
          >
            <LayoutDashboard className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden sm:inline">Dashboard</span>
          </Link>
        </div>
      </header>

      {/* Customer Selection Modal */}
      {isCustomerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all duration-200 flex flex-col max-h-[80vh]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/70">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                  <Users className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">
                  Select Customer for Bill
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCustomerModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="Search customer by name or phone..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                  autoFocus
                />
              </div>

              {/* Quick Default Action */}
              <button
                type="button"
                onClick={() => {
                  onSelectCustomer(null);
                  setIsCustomerModalOpen(false);
                }}
                className={`w-full mt-2.5 p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition ${
                  !selectedCustomer
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-800'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <User className="w-4 h-4 text-slate-500" />
                  <span>Walk-in Customer (Default Cash Sale)</span>
                </div>
                {!selectedCustomer && (
                  <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                )}
              </button>
            </div>

            {/* Customer List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Existing Customers
              </div>
              {isLoadingCustomers ? (
                <div className="text-center py-6 text-xs text-slate-400">
                  Loading customer directory...
                </div>
              ) : customers.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-400">
                  No registered customers found.
                </div>
              ) : (
                customers.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onSelectCustomer(c);
                      setIsCustomerModalOpen(false);
                    }}
                    className={`w-full p-2.5 rounded-xl border text-left text-xs flex items-center justify-between transition ${
                      selectedCustomer?.id === c.id
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-900'
                        : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-slate-900">{c.name}</div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {c.phone}
                      </div>
                    </div>
                    {selectedCustomer?.id === c.id && (
                      <CheckCircle2 className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                    )}
                  </button>
                ))
              )}
            </div>

            <div className="p-3 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setIsCustomerModalOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default POSHeader;
