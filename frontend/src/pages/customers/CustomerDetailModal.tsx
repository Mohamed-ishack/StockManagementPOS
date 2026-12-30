import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  User,
  Phone,
  Mail,
  MapPin,
  Building,
  CreditCard,
  Calendar,
  Clock,
  Edit2,
  DollarSign,
  ShoppingCart,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  FileText,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Trash2,
} from 'lucide-react';
import type { Customer, SaleResponse, PageResponse } from '../../types';
import customerService from '../../services/customerService';
import Badge from '../../components/common/Badge';
import { formatCurrency, formatDate } from '../../utils';
import { Link } from 'react-router-dom';

interface CustomerDetailModalProps {
  isOpen: boolean;
  customer: Customer | null;
  onClose: () => void;
  onEdit: (customer: Customer) => void;
  onDelete?: (customer: Customer) => void;
}

export const CustomerDetailModal: React.FC<CustomerDetailModalProps> = ({
  isOpen,
  customer,
  onClose,
  onEdit,
  onDelete,
}) => {
  const [salesPage, setSalesPage] = useState<PageResponse<SaleResponse> | null>(null);
  const [salesLoading, setSalesLoading] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'sales'>('overview');

  const fetchSalesHistory = useCallback(async (customerId: number, pageNum: number) => {
    setSalesLoading(true);
    try {
      const data = await customerService.getCustomerSalesHistory(customerId, {
        page: pageNum,
        size: 5,
        sort: 'saleDate,desc',
      });
      setSalesPage(data);
    } catch (err) {
      console.error('Failed to fetch sales history for customer', err);
    } finally {
      setSalesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen && customer) {
      fetchSalesHistory(customer.id, 0);
    } else {
      setSalesPage(null);
    }
  }, [isOpen, customer, fetchSalesHistory]);

  const handlePageChange = (newPage: number) => {
    if (!customer) return;
    fetchSalesHistory(customer.id, newPage);
  };

  if (!isOpen || !customer) return null;

  const currentBalance = customer.currentBalance ?? 0;
  const creditLimit = customer.creditLimit ?? 0;
  const isOverCredit = creditLimit > 0 && currentBalance > creditLimit;
  const creditUsagePercent = creditLimit > 0 ? Math.min(Math.round((currentBalance / creditLimit) * 100), 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all duration-200 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center space-x-3.5">
            <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600">
              <User className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900">{customer.name}</h2>
                <Badge variant={customer.active ? 'success' : 'neutral'} size="sm">
                  {customer.active ? 'Active' : 'Inactive'}
                </Badge>
                {isOverCredit && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                    <AlertTriangle className="w-3 h-3" /> Over Credit Limit
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 font-mono">Customer ID: #{customer.id}</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(customer);
              }}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-indigo-600 transition"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
            {onDelete && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDelete(customer);
                }}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 bg-white border border-rose-200 rounded-lg hover:bg-rose-50 hover:text-rose-800 transition"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                <span>Delete</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 px-6 bg-slate-50/40">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition flex items-center space-x-2 ${
              activeTab === 'overview'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Profile & Financials</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('sales')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition flex items-center space-x-2 ${
              activeTab === 'sales'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Sales Invoices ({customer.saleCount ?? 0})</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'overview' && (
            <>
              {/* Financial KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {/* Outstanding Balance */}
                <div
                  className={`p-4 rounded-xl border transition ${
                    currentBalance > 0
                      ? 'bg-amber-50/60 border-amber-200'
                      : 'bg-emerald-50/60 border-emerald-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600">Current Outstanding</span>
                    <DollarSign
                      className={`w-4 h-4 ${
                        currentBalance > 0 ? 'text-amber-600' : 'text-emerald-600'
                      }`}
                    />
                  </div>
                  <div
                    className={`mt-2 text-xl font-bold ${
                      currentBalance > 0 ? 'text-amber-800' : 'text-emerald-800'
                    }`}
                  >
                    {formatCurrency(currentBalance)}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 flex items-center gap-1">
                    {currentBalance > 0 ? (
                      <span className="text-amber-700 font-medium">Pending receivable</span>
                    ) : (
                      <span className="text-emerald-700 font-medium flex items-center">
                        <CheckCircle2 className="w-3 h-3 mr-0.5" /> All cleared
                      </span>
                    )}
                  </div>
                </div>

                {/* Credit Limit & Usage */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600">Credit Limit</span>
                    <CreditCard className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div className="mt-2 text-xl font-bold text-slate-900">
                    {creditLimit > 0 ? formatCurrency(creditLimit) : 'No Limit'}
                  </div>
                  {creditLimit > 0 ? (
                    <div className="mt-1.5 space-y-1">
                      <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            creditUsagePercent > 90 ? 'bg-rose-500' : 'bg-indigo-600'
                          }`}
                          style={{ width: `${Math.min(creditUsagePercent, 100)}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-500">
                        <span>Used: {creditUsagePercent}%</span>
                        <span>Avail: {formatCurrency(Math.max(creditLimit - currentBalance, 0))}</span>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-1 text-[11px] text-slate-500">Unrestricted credit terms</p>
                  )}
                </div>

                {/* Total Invoiced Sales */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600">Total Billed Sales</span>
                    <TrendingUp className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div className="mt-2 text-xl font-bold text-slate-900">
                    {formatCurrency(customer.totalSales ?? 0)}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {customer.saleCount ?? 0} invoices generated
                  </p>
                </div>

                {/* Total Paid & Settled */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600">Settled Payments</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="mt-2 text-xl font-bold text-emerald-700">
                    {formatCurrency(customer.totalPaid ?? 0)}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Returns: {formatCurrency(customer.totalReturns ?? 0)}
                  </p>
                </div>
              </div>

              {/* Details Split Columns */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Contact & Registration Information */}
                <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-xs space-y-3.5">
                  <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2">
                    <User className="w-4 h-4 text-indigo-600" />
                    <span>Contact Details</span>
                  </div>

                  <div className="space-y-2.5 text-sm">
                    <div className="flex items-center text-slate-700">
                      <Phone className="w-4 h-4 text-slate-400 mr-2.5 flex-shrink-0" />
                      <span className="font-medium">{customer.phone}</span>
                    </div>

                    <div className="flex items-center text-slate-700">
                      <Mail className="w-4 h-4 text-slate-400 mr-2.5 flex-shrink-0" />
                      {customer.email ? (
                        <a
                          href={`mailto:${customer.email}`}
                          className="text-indigo-600 hover:underline"
                        >
                          {customer.email}
                        </a>
                      ) : (
                        <span className="text-slate-400 italic">No email registered</span>
                      )}
                    </div>

                    <div className="flex items-center text-slate-700">
                      <Building className="w-4 h-4 text-slate-400 mr-2.5 flex-shrink-0" />
                      {customer.gstNumber ? (
                        <span className="font-mono bg-slate-100 px-2 py-0.5 rounded text-xs text-slate-800">
                          GSTIN: {customer.gstNumber}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic">No GST registered</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Billing Address Card */}
                <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-xs space-y-3.5">
                  <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2">
                    <MapPin className="w-4 h-4 text-amber-600" />
                    <span>Billing & Shipping Address</span>
                  </div>

                  <div className="space-y-1.5 text-sm text-slate-700">
                    {customer.address ? (
                      <p className="font-medium text-slate-800">{customer.address}</p>
                    ) : (
                      <p className="text-slate-400 italic">No street address configured</p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-600">
                      {customer.city && <span>City: {customer.city}</span>}
                      {customer.state && <span>• State: {customer.state}</span>}
                      {customer.pincode && <span>• PIN: {customer.pincode}</span>}
                    </div>
                  </div>
                </div>
              </div>

              {/* Ledger Summary */}
              <div className="p-5 bg-slate-50/80 rounded-xl border border-slate-200/80 text-xs text-slate-600 space-y-2">
                <div className="font-semibold text-slate-700 uppercase tracking-wide">
                  Ledger Calculation Summary
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-1">
                  <div>
                    <span className="text-slate-500 block">Opening Balance</span>
                    <span className="font-semibold text-slate-800">
                      {formatCurrency(customer.openingBalance ?? 0)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">+ Total Invoices</span>
                    <span className="font-semibold text-indigo-700">
                      {formatCurrency(customer.totalSales ?? 0)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">- Total Paid</span>
                    <span className="font-semibold text-emerald-700">
                      {formatCurrency(customer.totalPaid ?? 0)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">- Total Returns</span>
                    <span className="font-semibold text-rose-700">
                      {formatCurrency(customer.totalReturns ?? 0)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">= Net Outstanding</span>
                    <span className="font-bold text-amber-800">
                      {formatCurrency(currentBalance)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Audit Timestamps */}
              <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-100">
                <div className="flex items-center space-x-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Customer created: {formatDate(customer.createdAt)}</span>
                </div>
                {customer.updatedAt && (
                  <div className="flex items-center space-x-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Last updated: {formatDate(customer.updatedAt)}</span>
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'sales' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Sales Invoices</h3>
                  <p className="text-xs text-slate-500">
                    Detailed record of transactions and invoice settlement status
                  </p>
                </div>
                <Link
                  to="/sales/create"
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition shadow-xs"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>New Sale Order</span>
                </Link>
              </div>

              {salesLoading ? (
                <div className="py-12 text-center text-slate-400 space-y-2">
                  <div className="w-6 h-6 border-2 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin mx-auto" />
                  <p className="text-xs">Fetching sales invoice history...</p>
                </div>
              ) : salesPage && salesPage.content.length > 0 ? (
                <>
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                          <th className="py-3 px-4">Invoice #</th>
                          <th className="py-3 px-4">Sale Date</th>
                          <th className="py-3 px-4 text-right">Grand Total</th>
                          <th className="py-3 px-4 text-right">Paid</th>
                          <th className="py-3 px-4 text-right">Due Amount</th>
                          <th className="py-3 px-4 text-center">Payment Status</th>
                          <th className="py-3 px-4 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {salesPage.content.map((sale) => (
                          <tr key={sale.id} className="hover:bg-slate-50/70 transition">
                            <td className="py-3 px-4 font-mono font-medium text-indigo-600">
                              {sale.invoiceNumber}
                            </td>
                            <td className="py-3 px-4 text-slate-600">
                              {formatDate(sale.saleDate)}
                            </td>
                            <td className="py-3 px-4 text-right font-semibold text-slate-900">
                              {formatCurrency(sale.grandTotal)}
                            </td>
                            <td className="py-3 px-4 text-right text-emerald-700 font-medium">
                              {formatCurrency(sale.paidAmount)}
                            </td>
                            <td className="py-3 px-4 text-right font-medium text-amber-700">
                              {formatCurrency(sale.dueAmount)}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <Badge
                                variant={
                                  sale.paymentStatus === 'PAID'
                                    ? 'success'
                                    : sale.paymentStatus === 'PARTIAL'
                                    ? 'warning'
                                    : 'danger'
                                }
                                size="sm"
                              >
                                {sale.paymentStatus}
                              </Badge>
                            </td>
                            <td className="py-3 px-4 text-center">
                              <Link
                                to={`/sales/${sale.id}`}
                                className="inline-flex items-center text-indigo-600 hover:text-indigo-800 font-medium space-x-1"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>Details</span>
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  {salesPage.totalPages > 1 && (
                    <div className="flex items-center justify-between pt-2">
                      <span className="text-xs text-slate-500">
                        Page {salesPage.number + 1} of {salesPage.totalPages} ({salesPage.totalElements} invoices)
                      </span>
                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          onClick={() => handlePageChange(salesPage.number - 1)}
                          disabled={salesPage.first}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                          aria-label="Previous page"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePageChange(salesPage.number + 1)}
                          disabled={salesPage.last}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                          aria-label="Next page"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="py-10 text-center rounded-xl border border-dashed border-slate-200 p-6">
                  <RotateCcw className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-medium text-slate-700">No Sales Invoices Found</p>
                  <p className="text-xs text-slate-400 mt-1">
                    No completed or pending sales orders have been billed to this customer yet.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-4 border-t border-slate-100 bg-slate-50/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-100 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default CustomerDetailModal;
