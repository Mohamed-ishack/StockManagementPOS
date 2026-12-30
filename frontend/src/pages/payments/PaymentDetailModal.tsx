import React from 'react';
import {
  X,
  Receipt,
  Calendar,
  Clock,
  User,
  RotateCcw,
  ArrowDownLeft,
  ArrowUpRight,
  ShieldAlert,
} from 'lucide-react';
import type { PaymentResponse } from '../../types';
import Badge from '../../components/common/Badge';
import { formatCurrency, formatDate } from '../../utils';
import { useAuth } from '../../context/AuthContext';

interface PaymentDetailModalProps {
  isOpen: boolean;
  payment: PaymentResponse | null;
  onClose: () => void;
  onOpenRefund: (payment: PaymentResponse) => void;
}

export const PaymentDetailModal: React.FC<PaymentDetailModalProps> = ({
  isOpen,
  payment,
  onClose,
  onOpenRefund,
}) => {
  const { hasRole } = useAuth();

  if (!isOpen || !payment) return null;

  const isInflow =
    payment.referenceType === 'CUSTOMER_BALANCE' ||
    payment.referenceType === 'SALE';
  const isRefunded = payment.status === 'REFUNDED';
  const isAdmin = hasRole('ADMIN');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center space-x-3">
            <div
              className={`p-2.5 rounded-xl border ${
                isInflow
                  ? 'bg-emerald-50 border-emerald-100 text-emerald-600'
                  : 'bg-indigo-50 border-indigo-100 text-indigo-600'
              }`}
            >
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">{payment.paymentNumber}</h2>
                <Badge
                  variant={
                    payment.status === 'PAID'
                      ? 'success'
                      : payment.status === 'REFUNDED'
                      ? 'danger'
                      : payment.status === 'PARTIAL'
                      ? 'warning'
                      : 'info'
                  }
                  size="sm"
                >
                  {payment.status}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 font-mono">Payment ID: #{payment.id}</p>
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

        {/* Receipt Content */}
        <div className="p-6 space-y-5">
          {/* Amount Hero Card */}
          <div
            className={`p-5 rounded-2xl border text-center ${
              isRefunded
                ? 'bg-slate-50 border-slate-200 text-slate-400'
                : isInflow
                ? 'bg-emerald-50/50 border-emerald-200 text-emerald-900'
                : 'bg-indigo-50/50 border-indigo-200 text-indigo-900'
            }`}
          >
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white border border-slate-200/80 mb-2">
              {isInflow ? (
                <>
                  <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Inflow / Collection</span>
                </>
              ) : (
                <>
                  <ArrowUpRight className="w-3.5 h-3.5 text-indigo-600" />
                  <span className="text-indigo-700">Outflow / Payout</span>
                </>
              )}
            </div>

            <div
              className={`text-3xl font-extrabold ${
                isRefunded ? 'line-through text-slate-400' : ''
              }`}
            >
              {formatCurrency(payment.amount)}
            </div>

            <div className="mt-1.5 text-xs text-slate-500 flex items-center justify-center gap-2">
              <span className="font-semibold text-slate-700">Method:</span>
              <span className="bg-white px-2 py-0.5 rounded border border-slate-200 font-mono text-[11px]">
                {payment.paymentMethod}
              </span>
            </div>

            {isRefunded && (
              <div className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-lg">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Transaction Reversed & Refunded</span>
              </div>
            )}
          </div>

          {/* Reference Breakdown */}
          <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-2.5 text-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 pb-1.5 border-b border-slate-100">
              Transaction Details & Ledger Reference
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-slate-500 block">Reference Type</span>
                <span className="font-semibold text-slate-800">
                  {payment.referenceType.replace('_', ' ')}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Reference Entity</span>
                <span className="font-semibold text-slate-800">
                  {payment.referenceLabel || `#${payment.referenceId}`}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Payment Date</span>
                <span className="font-medium text-slate-700 flex items-center gap-1 mt-0.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  {formatDate(payment.paymentDate)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Transaction / UTR #</span>
                <span className="font-mono text-slate-700 mt-0.5 block truncate">
                  {payment.transactionId || 'N/A'}
                </span>
              </div>
            </div>

            {payment.notes && (
              <div className="pt-2 border-t border-slate-100">
                <span className="text-slate-500 block mb-0.5">Notes / Memo</span>
                <p className="text-slate-700 italic bg-slate-50 p-2 rounded-lg border border-slate-100">
                  "{payment.notes}"
                </p>
              </div>
            )}
          </div>

          {/* Audit Trail */}
          <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
            <div className="flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" />
              <span>Recorded by: <strong className="text-slate-600">{payment.createdBy || 'System'}</strong></span>
            </div>
            {payment.createdAt && (
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Timestamp: {formatDate(payment.createdAt)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50/50">
          <div>
            {!isRefunded && isAdmin && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenRefund(payment);
                }}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Refund Payment</span>
              </button>
            )}
          </div>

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

export default PaymentDetailModal;
