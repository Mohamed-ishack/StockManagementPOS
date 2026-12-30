import React from 'react';
import {
  X,
  RotateCcw,
  Receipt,
  ShoppingCart,
  Calendar,
  Clock,
  User,
  Truck,
} from 'lucide-react';
import type { SalesReturnResponse, PurchaseReturnResponse } from '../../types';
import Badge from '../../components/common/Badge';
import { formatCurrency, formatDate } from '../../utils';

interface ReturnDetailModalProps {
  isOpen: boolean;
  type: 'sales' | 'purchases';
  salesReturn: SalesReturnResponse | null;
  purchaseReturn: PurchaseReturnResponse | null;
  onClose: () => void;
}

export const ReturnDetailModal: React.FC<ReturnDetailModalProps> = ({
  isOpen,
  type,
  salesReturn,
  purchaseReturn,
  onClose,
}) => {
  if (!isOpen) return null;

  const isSales = type === 'sales';
  const data = isSales ? salesReturn : purchaseReturn;
  if (!data) return null;

  const returnNumber = data.returnNumber;
  const status = data.status;
  const returnDate = data.returnDate;
  const totalAmount = data.totalAmount;
  const createdAt = data.createdAt;

  const referenceInvoice = isSales
    ? salesReturn?.saleInvoiceNumber
    : purchaseReturn?.purchaseInvoiceNumber;

  const partyName = isSales
    ? salesReturn?.customerName || 'Walk-in Customer'
    : purchaseReturn?.supplierName || 'General Supplier';

  const reason = isSales ? salesReturn?.reason : (purchaseReturn as any)?.reason;

  const statusVariantMap: Record<string, 'success' | 'warning' | 'info' | 'danger' | 'neutral'> = {
    COMPLETED: 'success',
    APPROVED: 'info',
    PENDING: 'warning',
    REJECTED: 'danger',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all duration-200 flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-100 bg-slate-50/70 shrink-0">
          <div className="flex items-center space-x-3">
            <div
              className={`p-2.5 rounded-xl border ${
                isSales
                  ? 'bg-indigo-50 border-indigo-100 text-indigo-600'
                  : 'bg-amber-50 border-amber-100 text-amber-600'
              }`}
            >
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">{returnNumber}</h2>
                <Badge variant={statusVariantMap[status] || 'neutral'} size="sm">
                  {status}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 font-mono">
                {isSales ? 'Customer Sales Return' : 'Supplier Purchase Return'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* Key Reference Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                Original Reference
              </span>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                {isSales ? <Receipt className="w-3.5 h-3.5 text-indigo-600" /> : <ShoppingCart className="w-3.5 h-3.5 text-amber-600" />}
                <span>{referenceInvoice || '-'}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                {isSales ? 'Customer' : 'Supplier'}
              </span>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 truncate">
                {isSales ? <User className="w-3.5 h-3.5 text-slate-500" /> : <Truck className="w-3.5 h-3.5 text-slate-500" />}
                <span className="truncate">{partyName}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                {isSales ? 'Refund Total' : 'Credit Total'}
              </span>
              <div className="text-sm font-bold text-slate-900">
                {formatCurrency(totalAmount)}
              </div>
            </div>
          </div>

          {/* Reason */}
          {reason && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                Reason for Return
              </span>
              <p className="text-xs text-slate-700 leading-relaxed">{reason}</p>
            </div>
          )}

          {/* Returned Items List */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Returned Items Breakdown
            </h3>
            <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
              {(data.items || []).map((item: any) => (
                <div
                  key={item.id || item.productId}
                  className="p-3.5 text-xs flex items-center justify-between gap-3 hover:bg-slate-50/60 transition"
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-semibold text-slate-900 block truncate">
                      {item.productName}
                    </span>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                      <span className="font-mono">{item.productSku}</span>
                      <span>•</span>
                      <span>UnitPrice: {formatCurrency(item.unitPrice)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {item.action && (
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                          item.action === 'RESTOCK'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                            : item.action === 'SCRAP'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200/80'
                            : 'bg-amber-50 text-amber-700 border border-amber-200/80'
                        }`}
                      >
                        {item.action}
                      </span>
                    )}

                    <span className="font-semibold text-slate-700">
                      Qty: {item.quantity}
                    </span>

                    <span className="font-bold text-slate-900 min-w-[70px] text-right">
                      {formatCurrency(item.total)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Timestamps */}
          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Return Date: {formatDate(returnDate)}</span>
            </div>
            <div className="flex items-center gap-1.5 justify-end">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>Logged: {formatDate(createdAt)}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-4 border-t border-slate-100 bg-slate-50/60 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReturnDetailModal;
