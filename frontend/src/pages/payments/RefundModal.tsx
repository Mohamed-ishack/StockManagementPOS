import React, { useState } from 'react';
import { X, RotateCcw, AlertTriangle } from 'lucide-react';
import type { PaymentResponse } from '../../types';
import paymentService from '../../services/paymentService';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils';

interface RefundModalProps {
  isOpen: boolean;
  payment: PaymentResponse | null;
  onClose: () => void;
  onRefundCompleted: (refunded: PaymentResponse) => void;
}

export const RefundModal: React.FC<RefundModalProps> = ({
  isOpen,
  payment,
  onClose,
  onRefundCompleted,
}) => {
  const { success, error: toastError } = useToast();
  const [reason, setReason] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen || !payment) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      setErrorMsg('A valid reason for this refund is required.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const result = await paymentService.refundPayment(payment.id, trimmedReason);
      success(`Payment ${result.paymentNumber} refunded and ledger reversed.`);
      onRefundCompleted(result);
      onClose();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ||
        (err as { message?: string })?.message ||
        'Failed to issue refund. Check user privileges (Admin only).';
      setErrorMsg(msg);
      toastError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all duration-200">
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-100 bg-rose-50/50">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-rose-100 text-rose-600">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Refund Payment</h2>
              <p className="text-xs text-slate-500 font-mono">{payment.paymentNumber}</p>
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs">
              {errorMsg}
            </div>
          )}

          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 space-y-1">
            <div className="flex items-center space-x-1.5 font-bold text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Financial Reversal Warning</span>
            </div>
            <p>
              Refunding <strong>{formatCurrency(payment.amount)}</strong> will reinstate the outstanding dues on the associated invoice or account ledger.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reason for Refund <span className="text-rose-500">*</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              placeholder="e.g. Order cancellation, duplicate transaction, customer return agreement..."
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition resize-none"
              required
              maxLength={255}
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 rounded-xl hover:bg-rose-700 transition shadow-sm shadow-rose-200 disabled:opacity-60 flex items-center space-x-1.5"
            >
              {isSubmitting ? (
                <span>Processing...</span>
              ) : (
                <>
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Confirm Refund</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RefundModal;
