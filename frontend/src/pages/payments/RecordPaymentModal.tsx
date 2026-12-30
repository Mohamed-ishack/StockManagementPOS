import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  CreditCard,
  User,
  Truck,
  FileText,
  DollarSign,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Receipt,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-react';
import type {
  PaymentMethod,
  PaymentReferenceType,
  RecordPaymentRequest,
  PaymentResponse,
  Customer,
  SupplierOption,
  OutstandingBalanceResponse,
  SaleResponse,
  PurchaseResponse,
} from '../../types';
import paymentService from '../../services/paymentService';
import customerService from '../../services/customerService';
import purchaseService from '../../services/purchaseService';
import saleService from '../../services/saleService';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils';

interface RecordPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPaymentRecorded: (payment: PaymentResponse) => void;
  initialReferenceType?: PaymentReferenceType;
  initialReferenceId?: number;
}

export const RecordPaymentModal: React.FC<RecordPaymentModalProps> = ({
  isOpen,
  onClose,
  onPaymentRecorded,
  initialReferenceType = 'CUSTOMER_BALANCE',
  initialReferenceId,
}) => {
  const { success, error: toastError } = useToast();

  const [referenceType, setReferenceType] =
    useState<PaymentReferenceType>(initialReferenceType);
  const [referenceId, setReferenceId] = useState<string>(
    initialReferenceId ? String(initialReferenceId) : ''
  );

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [amount, setAmount] = useState<string>('');
  const [paymentDate, setPaymentDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [transactionId, setTransactionId] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  // Target entity options
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  const [sales, setSales] = useState<SaleResponse[]>([]);
  const [purchases, setPurchases] = useState<PurchaseResponse[]>([]);

  // Outstanding preview
  const [outstandingInfo, setOutstandingInfo] =
    useState<OutstandingBalanceResponse | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState<boolean>(false);

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Load selection lists
  const loadReferenceOptions = useCallback(async () => {
    try {
      if (referenceType === 'CUSTOMER_BALANCE') {
        const data = await customerService.getAllCustomers(true);
        setCustomers(data);
      } else if (referenceType === 'SUPPLIER_BALANCE') {
        const data = await purchaseService.getSuppliers();
        setSuppliers(data);
      } else if (referenceType === 'SALE') {
        const data = await saleService.getSales({ size: 50, sort: 'saleDate,desc' });
        // filter or sort sales that have dues
        setSales(data.content);
      } else if (referenceType === 'PURCHASE') {
        const data = await purchaseService.getPurchases({
          size: 50,
          sort: 'purchaseDate,desc',
        });
        setPurchases(data.content);
      }
    } catch (err) {
      console.error('Failed to load target options', err);
    }
  }, [referenceType]);

  useEffect(() => {
    if (isOpen) {
      loadReferenceOptions();
    }
  }, [isOpen, referenceType, loadReferenceOptions]);

  // When referenceId changes, fetch outstanding balance preview
  useEffect(() => {
    if (!referenceId || !isOpen) {
      setOutstandingInfo(null);
      return;
    }

    const numId = Number(referenceId);
    if (!numId) return;

    if (referenceType === 'CUSTOMER_BALANCE') {
      setIsLoadingPreview(true);
      paymentService
        .getCustomerOutstanding(numId)
        .then((data) => {
          setOutstandingInfo(data);
        })
        .catch(() => setOutstandingInfo(null))
        .finally(() => setIsLoadingPreview(false));
    } else if (referenceType === 'SUPPLIER_BALANCE') {
      setIsLoadingPreview(true);
      paymentService
        .getSupplierOutstanding(numId)
        .then((data) => {
          setOutstandingInfo(data);
        })
        .catch(() => setOutstandingInfo(null))
        .finally(() => setIsLoadingPreview(false));
    } else if (referenceType === 'SALE') {
      const selectedSale = sales.find((s) => s.id === numId);
      if (selectedSale) {
        setOutstandingInfo({
          entityType: 'SALE',
          entityId: selectedSale.id,
          entityIdentifier: selectedSale.invoiceNumber,
          totalAmount: selectedSale.grandTotal,
          totalPaid: selectedSale.paidAmount,
          totalReturns: 0,
          outstandingBalance: selectedSale.dueAmount,
          paymentStatus: selectedSale.paymentStatus,
        });
      }
    } else if (referenceType === 'PURCHASE') {
      const selectedPurchase = purchases.find((p) => p.id === numId);
      if (selectedPurchase) {
        setOutstandingInfo({
          entityType: 'PURCHASE',
          entityId: selectedPurchase.id,
          entityIdentifier: selectedPurchase.invoiceNumber,
          totalAmount: selectedPurchase.grandTotal,
          totalPaid: selectedPurchase.paidAmount,
          totalReturns: 0,
          outstandingBalance: selectedPurchase.dueAmount,
          paymentStatus: selectedPurchase.paymentStatus,
        });
      }
    } else {
      setOutstandingInfo(null);
    }
  }, [referenceId, referenceType, sales, purchases, isOpen]);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setReferenceType(initialReferenceType);
      setReferenceId(initialReferenceId ? String(initialReferenceId) : '');
      setPaymentMethod('CASH');
      setAmount('');
      setPaymentDate(new Date().toISOString().split('T')[0]);
      setTransactionId('');
      setNotes('');
      setFormError(null);
      setOutstandingInfo(null);
    }
  }, [isOpen, initialReferenceType, initialReferenceId]);

  if (!isOpen) return null;

  const handleQuickPayFull = () => {
    if (outstandingInfo && outstandingInfo.outstandingBalance > 0) {
      setAmount(String(outstandingInfo.outstandingBalance));
    }
  };

  const isInflow =
    referenceType === 'CUSTOMER_BALANCE' || referenceType === 'SALE';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const numRefId = Number(referenceId);
    if (!numRefId) {
      setFormError('Please select a valid partner, invoice, or reference entity.');
      return;
    }

    const numAmount = Number(amount);
    if (!numAmount || isNaN(numAmount) || numAmount <= 0) {
      setFormError('Payment amount must be greater than zero.');
      return;
    }

    if (!paymentDate) {
      setFormError('Payment date is required.');
      return;
    }

    // Backend validation check: Cannot exceed outstanding balance
    if (outstandingInfo && outstandingInfo.outstandingBalance !== undefined) {
      if (numAmount > outstandingInfo.outstandingBalance) {
        setFormError(
          `Payment amount (${formatCurrency(numAmount)}) cannot exceed the outstanding balance of ${formatCurrency(outstandingInfo.outstandingBalance)}.`
        );
        return;
      }
    }

    setIsSubmitting(true);

    const payload: RecordPaymentRequest = {
      paymentMethod,
      amount: numAmount,
      paymentDate,
      referenceType,
      referenceId: numRefId,
      transactionId: transactionId.trim() || undefined,
      notes: notes.trim() || undefined,
    };

    try {
      const response = await paymentService.recordPayment(payload);
      success(`Payment ${response.paymentNumber} of ${formatCurrency(response.amount)} recorded successfully.`);
      onPaymentRecorded(response);
      onClose();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ||
        (err as { message?: string })?.message ||
        'Failed to record payment. Please review input amounts.';
      setFormError(msg);
      toastError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all duration-200 max-h-[92vh] flex flex-col">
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
              {isInflow ? (
                <ArrowDownLeft className="w-5 h-5" />
              ) : (
                <ArrowUpRight className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {isInflow ? 'Receive Payment (Inflow)' : 'Record Payment (Outflow)'}
              </h2>
              <p className="text-xs text-slate-500">
                Unified financial ledger settlement with automated balance reconciliation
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {formError && (
            <div className="flex items-start space-x-3 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-500" />
              <span>{formError}</span>
            </div>
          )}

          {/* Reference Type Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Select Transaction / Ledger Reference
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <button
                type="button"
                onClick={() => {
                  setReferenceType('CUSTOMER_BALANCE');
                  setReferenceId('');
                }}
                className={`py-2 px-2.5 rounded-xl text-xs font-semibold border flex flex-col items-center gap-1 transition ${
                  referenceType === 'CUSTOMER_BALANCE'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-xs'
                    : 'bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <User className="w-4 h-4" />
                <span>Customer</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setReferenceType('SALE');
                  setReferenceId('');
                }}
                className={`py-2 px-2.5 rounded-xl text-xs font-semibold border flex flex-col items-center gap-1 transition ${
                  referenceType === 'SALE'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-xs'
                    : 'bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Receipt className="w-4 h-4" />
                <span>Sale Invoice</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setReferenceType('SUPPLIER_BALANCE');
                  setReferenceId('');
                }}
                className={`py-2 px-2.5 rounded-xl text-xs font-semibold border flex flex-col items-center gap-1 transition ${
                  referenceType === 'SUPPLIER_BALANCE'
                    ? 'bg-indigo-50 border-indigo-300 text-indigo-800 shadow-xs'
                    : 'bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Truck className="w-4 h-4" />
                <span>Supplier</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setReferenceType('PURCHASE');
                  setReferenceId('');
                }}
                className={`py-2 px-2.5 rounded-xl text-xs font-semibold border flex flex-col items-center gap-1 transition ${
                  referenceType === 'PURCHASE'
                    ? 'bg-indigo-50 border-indigo-300 text-indigo-800 shadow-xs'
                    : 'bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>Purchase</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setReferenceType('EXPENSE');
                  setReferenceId('');
                }}
                className={`py-2 px-2.5 rounded-xl text-xs font-semibold border flex flex-col items-center gap-1 transition ${
                  referenceType === 'EXPENSE'
                    ? 'bg-purple-50 border-purple-300 text-purple-800 shadow-xs'
                    : 'bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <DollarSign className="w-4 h-4" />
                <span>Expense</span>
              </button>
            </div>
          </div>

          {/* Dynamic Target Entity Selection */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {referenceType === 'CUSTOMER_BALANCE' && 'Select Customer Account *'}
              {referenceType === 'SUPPLIER_BALANCE' && 'Select Supplier Account *'}
              {referenceType === 'SALE' && 'Select Sale Invoice *'}
              {referenceType === 'PURCHASE' && 'Select Purchase Order *'}
              {referenceType === 'EXPENSE' && 'Expense Record ID *'}
            </label>

            {referenceType === 'CUSTOMER_BALANCE' && (
              <select
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                required
              >
                <option value="">-- Choose Customer --</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.phone}) — Bal: {formatCurrency(c.currentBalance)}
                  </option>
                ))}
              </select>
            )}

            {referenceType === 'SUPPLIER_BALANCE' && (
              <select
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                required
              >
                <option value="">-- Choose Supplier --</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.companyName ? `(${s.companyName})` : ''} — {s.phone}
                  </option>
                ))}
              </select>
            )}

            {referenceType === 'SALE' && (
              <select
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                required
              >
                <option value="">-- Choose Sale Invoice --</option>
                {sales.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.invoiceNumber} — {s.customerName} | Due: {formatCurrency(s.dueAmount)} (Total: {formatCurrency(s.grandTotal)})
                  </option>
                ))}
              </select>
            )}

            {referenceType === 'PURCHASE' && (
              <select
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                required
              >
                <option value="">-- Choose Purchase Invoice --</option>
                {purchases.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.invoiceNumber} — {p.supplierName} | Due: {formatCurrency(p.dueAmount)} (Total: {formatCurrency(p.grandTotal)})
                  </option>
                ))}
              </select>
            )}

            {referenceType === 'EXPENSE' && (
              <input
                type="number"
                min="1"
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                placeholder="Enter Expense record ID..."
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                required
              >
              </input>
            )}
          </div>

          {/* Live Outstanding Preview Card */}
          {isLoadingPreview && (
            <div className="p-3 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200/80 animate-pulse">
              Fetching outstanding ledger balance...
            </div>
          )}

          {!isLoadingPreview && outstandingInfo && (
            <div className="p-4 bg-indigo-50/40 rounded-xl border border-indigo-100 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">
                  {outstandingInfo.entityIdentifier}
                </span>
                <span className="text-xs text-indigo-700 font-medium">
                  Status: {outstandingInfo.paymentStatus}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-indigo-100/60">
                <div>
                  <span className="text-[11px] text-slate-500 block">Total Invoiced</span>
                  <span className="text-xs font-bold text-slate-800">
                    {formatCurrency(outstandingInfo.totalAmount)}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Settled</span>
                  <span className="text-xs font-bold text-emerald-700">
                    {formatCurrency(outstandingInfo.totalPaid)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-500 block">Pending Outstanding</span>
                  <span className="text-sm font-extrabold text-amber-800">
                    {formatCurrency(outstandingInfo.outstandingBalance)}
                  </span>
                </div>
              </div>

              {outstandingInfo.outstandingBalance > 0 && (
                <div className="pt-1.5 flex justify-end">
                  <button
                    type="button"
                    onClick={handleQuickPayFull}
                    className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 underline transition"
                  >
                    Auto-fill Full Balance ({formatCurrency(outstandingInfo.outstandingBalance)})
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Payment Amount & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Amount (₹) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400">
                  <DollarSign className="w-4 h-4" />
                </span>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm font-semibold bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Payment Date <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400">
                  <Calendar className="w-4 h-4" />
                </span>
                <input
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                  required
                />
              </div>
            </div>
          </div>

          {/* Payment Method & Transaction ID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Payment Method <span className="text-rose-500">*</span>
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                required
              >
                <option value="CASH">Cash</option>
                <option value="UPI">UPI / QR Code</option>
                <option value="CARD">Debit / Credit Card</option>
                <option value="BANK_TRANSFER">Bank Transfer / NEFT / IMPS</option>
                <option value="CREDIT">Store Credit / Ledger Note</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Transaction ID / Ref #
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400">
                  <CreditCard className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  placeholder="e.g. UPI-98721348, CHQ-4091"
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                  maxLength={100}
                />
              </div>
            </div>
          </div>

          {/* Notes / Remarks */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Notes / Memo
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Add optional payment details, invoice cross-references, or memo..."
              className="w-full px-3.5 py-2 text-sm bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition resize-none"
              maxLength={255}
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 focus:outline-none transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`px-5 py-2.5 text-sm font-medium text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-60 disabled:cursor-not-allowed shadow-sm transition flex items-center space-x-2 ${
                isInflow
                  ? 'bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-500 shadow-emerald-200'
                  : 'bg-indigo-600 hover:bg-indigo-700 focus:ring-indigo-500 shadow-indigo-200'
              }`}
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Recording...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {isInflow ? 'Receive Funds' : 'Record Payout'}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RecordPaymentModal;
