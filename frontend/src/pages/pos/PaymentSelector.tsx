import React from 'react';
import {
  Banknote,
  QrCode,
  CreditCard,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import type { PaymentMethod } from '../../types';
import { formatCurrency } from '../../utils';

interface PaymentSelectorProps {
  paymentMethod: PaymentMethod;
  onPaymentMethodChange: (method: PaymentMethod) => void;
  grandTotal: number;
  cashReceived: string;
  onCashReceivedChange: (val: string) => void;
  transactionReference: string;
  onTransactionReferenceChange: (val: string) => void;
}

export const PaymentSelector: React.FC<PaymentSelectorProps> = ({
  paymentMethod,
  onPaymentMethodChange,
  grandTotal,
  cashReceived,
  onCashReceivedChange,
  transactionReference,
  onTransactionReferenceChange,
}) => {
  const numCash = Number(cashReceived) || 0;
  const change = Math.max(0, numCash - grandTotal);
  const isCashInsufficient = paymentMethod === 'CASH' && numCash < grandTotal && grandTotal > 0;

  const handleQuickCash = (amount: number) => {
    onCashReceivedChange(String(amount));
  };

  const handleAddCash = (increment: number) => {
    const current = Number(cashReceived) || grandTotal;
    onCashReceivedChange(String(current + increment));
  };

  return (
    <div className="space-y-3">
      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
        Payment Method
      </label>

      {/* Large Touch Buttons */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => {
            onPaymentMethodChange('CASH');
            if (!cashReceived || Number(cashReceived) < grandTotal) {
              onCashReceivedChange(String(grandTotal));
            }
          }}
          className={`py-3 px-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition ${
            paymentMethod === 'CASH'
              ? 'bg-emerald-50 border-emerald-400 text-emerald-800 shadow-xs ring-2 ring-emerald-500/20'
              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300'
          }`}
        >
          <Banknote className="w-5 h-5 text-emerald-600" />
          <span className="text-xs font-bold">CASH</span>
        </button>

        <button
          type="button"
          onClick={() => onPaymentMethodChange('UPI')}
          className={`py-3 px-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition ${
            paymentMethod === 'UPI'
              ? 'bg-indigo-50 border-indigo-400 text-indigo-800 shadow-xs ring-2 ring-indigo-500/20'
              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300'
          }`}
        >
          <QrCode className="w-5 h-5 text-indigo-600" />
          <span className="text-xs font-bold">GPay / UPI</span>
        </button>

        <button
          type="button"
          onClick={() => onPaymentMethodChange('CARD')}
          className={`py-3 px-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition ${
            paymentMethod === 'CARD'
              ? 'bg-blue-50 border-blue-400 text-blue-800 shadow-xs ring-2 ring-blue-500/20'
              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300'
          }`}
        >
          <CreditCard className="w-5 h-5 text-blue-600" />
          <span className="text-xs font-bold">CARD</span>
        </button>
      </div>

      {/* Dynamic Sub-Form based on payment method */}
      {paymentMethod === 'CASH' && (
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/90 space-y-2.5 animate-fade-in">
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-[11px] font-semibold text-slate-700">
                Cash Received (₹)
              </label>
              <button
                type="button"
                onClick={() => handleQuickCash(grandTotal)}
                className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded transition"
              >
                Exact Cash
              </button>
            </div>
            <input
              type="number"
              min="0"
              step="any"
              value={cashReceived}
              onChange={(e) => onCashReceivedChange(e.target.value)}
              placeholder="0.00"
              className="w-full px-3 py-2 text-sm font-bold bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          {/* Quick Denominations */}
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {[50, 100, 200, 500].map((inc) => (
              <button
                key={inc}
                type="button"
                onClick={() => handleAddCash(inc)}
                className="px-2 py-1 bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 rounded-md text-[10px] font-mono font-medium transition"
              >
                +₹{inc}
              </button>
            ))}
          </div>

          {/* Change Display */}
          <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">Change Due:</span>
            <span
              className={`text-sm font-extrabold font-mono ${
                change > 0 ? 'text-emerald-700' : 'text-slate-800'
              }`}
            >
              {formatCurrency(change)}
            </span>
          </div>

          {isCashInsufficient && (
            <div className="flex items-center space-x-1.5 text-[11px] text-amber-700 bg-amber-50 p-2 rounded-lg border border-amber-200">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 text-amber-600" />
              <span>Received amount is less than total amount</span>
            </div>
          )}
        </div>
      )}

      {paymentMethod === 'UPI' && (
        <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100 space-y-2 animate-fade-in">
          <div className="flex items-center space-x-2 text-xs font-semibold text-indigo-900">
            <CheckCircle2 className="w-4 h-4 text-indigo-600" />
            <span>Scan QR / Request via GPay, PhonePe, Paytm</span>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              UPI Reference / Transaction ID (Optional)
            </label>
            <input
              type="text"
              value={transactionReference}
              onChange={(e) => onTransactionReferenceChange(e.target.value)}
              placeholder="e.g. UPI-12345678"
              className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
              maxLength={100}
            />
          </div>
        </div>
      )}

      {paymentMethod === 'CARD' && (
        <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100 space-y-2 animate-fade-in">
          <div className="flex items-center space-x-2 text-xs font-semibold text-blue-900">
            <CheckCircle2 className="w-4 h-4 text-blue-600" />
            <span>Swipe / Tap POS Terminal</span>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Card Auth Code / Last 4 Digits (Optional)
            </label>
            <input
              type="text"
              value={transactionReference}
              onChange={(e) => onTransactionReferenceChange(e.target.value)}
              placeholder="e.g. AUTH-9871 or Last 4 Digits"
              className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
              maxLength={100}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentSelector;
