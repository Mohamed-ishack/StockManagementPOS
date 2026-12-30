import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Truck,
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
  RotateCcw,
  FileText,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Trash2,
} from 'lucide-react';
import type { Supplier, PurchaseResponse, PageResponse } from '../../types';
import supplierService from '../../services/supplierService';
import Badge from '../../components/common/Badge';
import { formatCurrency, formatDate } from '../../utils';
import { Link } from 'react-router-dom';

interface SupplierDetailModalProps {
  isOpen: boolean;
  supplier: Supplier | null;
  onClose: () => void;
  onEdit: (supplier: Supplier) => void;
  onDelete?: (supplier: Supplier) => void;
}

export const SupplierDetailModal: React.FC<SupplierDetailModalProps> = ({
  isOpen,
  supplier,
  onClose,
  onEdit,
  onDelete,
}) => {
  const [purchasesPage, setPurchasesPage] = useState<PageResponse<PurchaseResponse> | null>(null);
  const [purchasesLoading, setPurchasesLoading] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'purchases'>('overview');

  const fetchPurchaseHistory = useCallback(async (supplierId: number, pageNum: number) => {
    setPurchasesLoading(true);
    try {
      const data = await supplierService.getSupplierPurchaseHistory(supplierId, {
        page: pageNum,
        size: 5,
        sort: 'purchaseDate,desc',
      });
      setPurchasesPage(data);
    } catch (err) {
      console.error('Failed to fetch purchase history for supplier', err);
    } finally {
      setPurchasesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen && supplier) {
      fetchPurchaseHistory(supplier.id, 0);
    } else {
      setPurchasesPage(null);
    }
  }, [isOpen, supplier, fetchPurchaseHistory]);

  const handlePageChange = (newPage: number) => {
    if (!supplier) return;
    fetchPurchaseHistory(supplier.id, newPage);
  };

  if (!isOpen || !supplier) return null;

  const currentBalance = supplier.currentBalance ?? 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all duration-200 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center space-x-3.5">
            <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900">{supplier.name}</h2>
                <Badge variant={supplier.active ? 'success' : 'neutral'} size="sm">
                  {supplier.active ? 'Active' : 'Inactive'}
                </Badge>
                {supplier.companyName && (
                  <span className="text-xs text-slate-500 font-medium bg-slate-100 px-2 py-0.5 rounded-md">
                    {supplier.companyName}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 font-mono">Supplier ID: #{supplier.id}</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(supplier);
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
                  onDelete(supplier);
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
            <Truck className="w-4 h-4" />
            <span>Profile & Financials</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('purchases')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition flex items-center space-x-2 ${
              activeTab === 'purchases'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Purchase Orders ({supplier.purchaseCount ?? 0})</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'overview' && (
            <>
              {/* Financial KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {/* Outstanding Payable */}
                <div
                  className={`p-4 rounded-xl border transition ${
                    currentBalance > 0
                      ? 'bg-amber-50/60 border-amber-200'
                      : 'bg-emerald-50/60 border-emerald-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600">Pending Payable</span>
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
                      <span className="text-amber-700 font-medium">Payment owed to vendor</span>
                    ) : (
                      <span className="text-emerald-700 font-medium flex items-center">
                        <CheckCircle2 className="w-3 h-3 mr-0.5" /> All dues cleared
                      </span>
                    )}
                  </div>
                </div>

                {/* Total Purchases */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600">Total Purchases</span>
                    <TrendingUp className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div className="mt-2 text-xl font-bold text-slate-900">
                    {formatCurrency(supplier.totalPurchases ?? 0)}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {supplier.purchaseCount ?? 0} orders received
                  </p>
                </div>

                {/* Total Paid & Settled */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600">Total Settled</span>
                    <CreditCard className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="mt-2 text-xl font-bold text-emerald-700">
                    {formatCurrency(supplier.totalPaid ?? 0)}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">Payments made to supplier</p>
                </div>

                {/* Total Returns */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600">Purchase Returns</span>
                    <RotateCcw className="w-4 h-4 text-purple-600" />
                  </div>
                  <div className="mt-2 text-xl font-bold text-purple-700">
                    {formatCurrency(supplier.totalReturns ?? 0)}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">Debit notes / goods returned</p>
                </div>
              </div>

              {/* Information Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Contact & Business Info */}
                <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-4">
                  <div className="flex items-center space-x-2 pb-3 border-b border-slate-100">
                    <Building className="w-4 h-4 text-indigo-600" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Company & Contact Details
                    </h3>
                  </div>

                  <div className="space-y-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 text-xs flex items-center gap-1.5">
                        <Truck className="w-3.5 h-3.5" /> Contact Person
                      </span>
                      <span className="font-semibold text-slate-900">{supplier.name}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 text-xs flex items-center gap-1.5">
                        <Building className="w-3.5 h-3.5" /> Company Name
                      </span>
                      <span className="font-medium text-slate-900">
                        {supplier.companyName || '—'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 text-xs flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5" /> Phone Number
                      </span>
                      <a
                        href={`tel:${supplier.phone}`}
                        className="font-medium text-indigo-600 hover:underline"
                      >
                        {supplier.phone}
                      </a>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 text-xs flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5" /> Email
                      </span>
                      {supplier.email ? (
                        <a
                          href={`mailto:${supplier.email}`}
                          className="font-medium text-indigo-600 hover:underline"
                        >
                          {supplier.email}
                        </a>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 text-xs flex items-center gap-1.5">
                        <Building className="w-3.5 h-3.5" /> GSTIN / Tax ID
                      </span>
                      <span className="font-mono text-slate-900">
                        {supplier.gstNumber || 'Unregistered'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 text-xs flex items-center gap-1.5">
                        <DollarSign className="w-3.5 h-3.5" /> Opening Balance
                      </span>
                      <span className="font-medium text-slate-800">
                        {formatCurrency(supplier.openingBalance ?? 0)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Location & Account Metadata */}
                <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-4">
                  <div className="flex items-center space-x-2 pb-3 border-b border-slate-100">
                    <MapPin className="w-4 h-4 text-amber-600" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Address & Timeline
                    </h3>
                  </div>

                  <div className="space-y-3 text-sm">
                    <div>
                      <span className="text-slate-500 text-xs block mb-1">Dispatch / Street Address</span>
                      <p className="text-slate-800 font-medium">
                        {supplier.address || 'No street address on file'}
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                      <div>
                        <span className="text-slate-500 text-[11px] block">City</span>
                        <span className="font-medium text-slate-800 text-xs">
                          {supplier.city || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-[11px] block">State</span>
                        <span className="font-medium text-slate-800 text-xs">
                          {supplier.state || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-[11px] block">Pincode</span>
                        <span className="font-medium text-slate-800 text-xs font-mono">
                          {supplier.pincode || '—'}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" /> Registered Date:
                        </span>
                        <span className="text-slate-700">
                          {supplier.createdAt ? formatDate(supplier.createdAt) : '—'}
                        </span>
                      </div>
                      {supplier.updatedAt && (
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" /> Last Modified:
                          </span>
                          <span className="text-slate-700">{formatDate(supplier.updatedAt)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'purchases' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <FileText className="w-4 h-4 text-indigo-600" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Purchase Order History
                  </h3>
                </div>
                <Link
                  to="/purchases/create"
                  className="inline-flex items-center space-x-1 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition"
                >
                  <span>New Purchase Order</span>
                </Link>
              </div>

              {purchasesLoading ? (
                <div className="py-12 text-center text-slate-400">
                  <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                  <p className="text-xs">Loading purchase history...</p>
                </div>
              ) : !purchasesPage || purchasesPage.content.length === 0 ? (
                <div className="py-10 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  <ShoppingCart className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-700">No purchase orders found</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    No orders have been placed with this supplier yet.
                  </p>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-xs">
                  <table className="w-full text-left text-xs text-slate-600">
                    <thead className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-700">
                      <tr>
                        <th className="py-3 px-4">Invoice #</th>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4 text-right">Grand Total</th>
                        <th className="py-3 px-4 text-right">Paid</th>
                        <th className="py-3 px-4 text-right">Due</th>
                        <th className="py-3 px-4 text-center">Payment</th>
                        <th className="py-3 px-4 text-center">Status</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {purchasesPage.content.map((po) => {
                        return (
                          <tr key={po.id} className="hover:bg-slate-50/70 transition">
                            <td className="py-3 px-4 font-mono font-semibold text-indigo-600">
                              {po.invoiceNumber}
                            </td>
                            <td className="py-3 px-4 text-slate-500">
                              {formatDate(po.purchaseDate)}
                            </td>
                            <td className="py-3 px-4 text-right font-bold text-slate-900">
                              {formatCurrency(po.grandTotal)}
                            </td>
                            <td className="py-3 px-4 text-right text-emerald-600 font-medium">
                              {formatCurrency(po.paidAmount || 0)}
                            </td>
                            <td className="py-3 px-4 text-right font-medium text-amber-700">
                              {formatCurrency(po.dueAmount || 0)}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <Badge
                                variant={
                                  po.paymentStatus === 'PAID'
                                    ? 'success'
                                    : po.paymentStatus === 'PARTIAL'
                                    ? 'warning'
                                    : 'danger'
                                }
                                size="sm"
                              >
                                {po.paymentStatus}
                              </Badge>
                            </td>
                            <td className="py-3 px-4 text-center">
                              <Badge
                                variant={
                                  po.status === 'RECEIVED'
                                    ? 'success'
                                    : po.status === 'CANCELLED'
                                    ? 'danger'
                                    : 'neutral'
                                }
                                size="sm"
                              >
                                {po.status}
                              </Badge>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <Link
                                to={`/purchases/${po.id}`}
                                className="text-indigo-600 hover:text-indigo-800 font-semibold hover:underline"
                              >
                                View
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  {/* Sub-pagination for purchases */}
                  {purchasesPage.totalPages > 1 && (
                    <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-xs">
                      <span className="text-slate-500">
                        Page {purchasesPage.number + 1} of {purchasesPage.totalPages} (
                        {purchasesPage.totalElements} orders)
                      </span>
                      <div className="flex items-center space-x-1">
                        <button
                          type="button"
                          onClick={() => handlePageChange(purchasesPage.number - 1)}
                          disabled={purchasesPage.first}
                          className="p-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 transition"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePageChange(purchasesPage.number + 1)}
                          disabled={purchasesPage.last}
                          className="p-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 transition"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SupplierDetailModal;
