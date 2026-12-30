import React, { useEffect } from 'react';
import {
  CheckCircle2,
  Printer,
  FileText,
  RotateCcw,
  ArrowRight,
  Copy,
  Check,
} from 'lucide-react';
import type { SaleResponse } from '../../types';
import { formatCurrency } from '../../utils';

interface SaleSuccessModalProps {
  sale: SaleResponse;
  cashReceived?: number;
  changeAmount?: number;
  paymentMethod?: string;
  onNewSale: () => void;
  onViewReceipt: () => void;
  onPrintReceipt: () => void;
}

export const SaleSuccessModal: React.FC<SaleSuccessModalProps> = ({
  sale,
  cashReceived,
  changeAmount,
  paymentMethod = 'CASH',
  onNewSale,
  onViewReceipt,
  onPrintReceipt,
}) => {
  const [copied, setCopied] = React.useState(false);

  // Allow Enter key to quickly trigger New Sale
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        onNewSale();
      } else if (e.key === 'p' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        onPrintReceipt();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onNewSale, onPrintReceipt]);

  const handleCopyInvoice = () => {
    if (sale.invoiceNumber) {
      navigator.clipboard.writeText(sale.invoiceNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const actualPaymentMethod = paymentMethod.toUpperCase();
  const actualCash = cashReceived !== undefined ? cashReceived : sale.paidAmount;
  const actualChange =
    changeAmount !== undefined
      ? changeAmount
      : Math.max(0, actualCash - sale.grandTotal);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 text-center animate-in fade-in zoom-in-95 duration-200">
        {/* Success Icon */}
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4 ring-8 ring-emerald-50">
          <CheckCircle2 className="w-10 h-10 stroke-[2.2]" />
        </div>

        {/* Title */}
        <h3 className="text-xl font-black text-slate-900 tracking-tight">
          Sale Completed!
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          Stock updated and transaction recorded atomically.
        </p>

        {/* Invoice details card */}
        <div className="my-5 p-4 rounded-2xl bg-slate-50 border border-slate-100 text-left space-y-2">
          {/* Invoice Number */}
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Invoice Number</span>
            <div className="flex items-center space-x-1 font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
              <span>{sale.invoiceNumber}</span>
              <button
                type="button"
                onClick={handleCopyInvoice}
                className="text-slate-400 hover:text-slate-700 transition"
                title="Copy Invoice Number"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Customer */}
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Customer</span>
            <span className="font-semibold text-slate-800">
              {sale.customerName || 'Walk-in Customer'}
            </span>
          </div>

          {/* Payment Method */}
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Payment Mode</span>
            <span className="font-bold text-slate-800">{actualPaymentMethod}</span>
          </div>

          {/* Total Amount */}
          <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/60">
            <span className="text-slate-600 font-bold">Total Paid</span>
            <span className="font-mono font-bold text-base text-indigo-600">
              {formatCurrency(sale.grandTotal)}
            </span>
          </div>

          {/* Change return if Cash */}
          {actualPaymentMethod === 'CASH' && (
            <div className="flex items-center justify-between text-xs pt-1 bg-emerald-50/70 p-2 rounded-xl border border-emerald-100">
              <span className="text-emerald-800 font-bold">Change to Return</span>
              <span className="font-mono font-black text-emerald-700 text-base">
                {formatCurrency(actualChange)}
              </span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="space-y-2.5">
          {/* Primary Action: New Sale */}
          <button
            type="button"
            onClick={onNewSale}
            className="w-full py-3.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-md shadow-indigo-600/20 active:scale-[0.99] transition flex items-center justify-center space-x-2"
            autoFocus
          >
            <RotateCcw className="w-4 h-4" />
            <span>START NEW SALE (Enter)</span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </button>

          {/* Secondary Actions: Print & View */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onPrintReceipt}
              className="py-2.5 px-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl font-semibold text-xs transition flex items-center justify-center space-x-1.5 shadow-2xs"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              <span>Print Receipt</span>
            </button>

            <button
              type="button"
              onClick={onViewReceipt}
              className="py-2.5 px-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl font-semibold text-xs transition flex items-center justify-center space-x-1.5 shadow-2xs"
            >
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              <span>View Receipt</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SaleSuccessModal;
