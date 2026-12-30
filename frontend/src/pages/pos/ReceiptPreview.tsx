import React, { useRef } from 'react';
import { Printer, X } from 'lucide-react';
import type { SaleResponse, BusinessSettings } from '../../types';
import { formatCurrency, formatDateTime } from '../../utils';

interface ReceiptPreviewProps {
  sale: SaleResponse;
  settings?: BusinessSettings | null;
  onClose: () => void;
  cashReceived?: number;
  changeAmount?: number;
  paymentMethod?: string;
  transactionReference?: string;
}

export const ReceiptPreview: React.FC<ReceiptPreviewProps> = ({
  sale,
  settings,
  onClose,
  cashReceived,
  changeAmount,
  paymentMethod = 'CASH',
  transactionReference,
}) => {
  const receiptRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    window.print();
  };

  const businessName =
    settings?.businessName || settings?.companyName || 'RETAIL STORE';
  const address = settings?.address || 'Main Street, Market Area';
  const phone = settings?.phone || '+91 98765 43210';
  const taxId = settings?.taxIdentificationNumber || settings?.gstNumber;

  const actualPaymentMethod = paymentMethod.toUpperCase();
  const actualCashReceived =
    cashReceived !== undefined ? cashReceived : sale.paidAmount;
  const actualChange =
    changeAmount !== undefined
      ? changeAmount
      : Math.max(0, actualCashReceived - sale.grandTotal);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      {/* Container */}
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Controls Header (Hidden during print) */}
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80 print:hidden">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Tax Invoice / Receipt
            </span>
            <span className="text-xs font-mono text-indigo-600 font-semibold">
              {sale.invoiceNumber}
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs transition"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print (Ctrl+P)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/50 transition"
              aria-label="Close receipt"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Receipt Body */}
        <div className="overflow-y-auto p-6 scrollbar-thin scrollbar-thumb-slate-200">
          {/* Printable Receipt Card */}
          <div
            ref={receiptRef}
            id="printable-receipt"
            className="w-full max-w-[340px] mx-auto bg-white p-5 border border-dashed border-slate-300 rounded-xl font-mono text-xs text-slate-800 space-y-4 print:border-none print:p-0 print:m-0 print:max-w-none"
          >
            {/* Header: Store details */}
            <div className="text-center space-y-1 pb-3 border-b border-dashed border-slate-300">
              <h2 className="text-base font-black tracking-tight text-slate-900 font-sans uppercase">
                {businessName}
              </h2>
              {address && (
                <p className="text-[11px] text-slate-500 font-sans leading-tight">
                  {address}
                </p>
              )}
              {phone && (
                <p className="text-[11px] text-slate-500 font-sans">
                  Tel: {phone}
                </p>
              )}
              {taxId && (
                <p className="text-[10px] text-slate-500 font-mono">
                  GST/TAX ID: {taxId}
                </p>
              )}
            </div>

            {/* Bill Meta */}
            <div className="text-[11px] space-y-1 pb-3 border-b border-dashed border-slate-300">
              <div className="flex justify-between">
                <span className="text-slate-500">Invoice:</span>
                <span className="font-bold text-slate-900">{sale.invoiceNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date:</span>
                <span>{formatDateTime(sale.saleDate || sale.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Customer:</span>
                <span className="font-semibold text-slate-900 truncate max-w-[180px]">
                  {sale.customerName || 'Walk-in Customer'}
                </span>
              </div>
              {sale.customerPhone && sale.customerPhone !== '0000000000' && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Phone:</span>
                  <span>{sale.customerPhone}</span>
                </div>
              )}
            </div>

            {/* Items Table */}
            <div className="space-y-2 pb-3 border-b border-dashed border-slate-300">
              <div className="flex justify-between text-[10px] uppercase font-bold text-slate-400 pb-1 border-b border-slate-100">
                <span className="w-1/2">Item</span>
                <span className="w-1/4 text-center">Qty x Rate</span>
                <span className="w-1/4 text-right">Amount</span>
              </div>

              {sale.items.map((item, idx) => {
                const lineTotal =
                  item.total || item.quantity * item.sellingPrice - (item.discount || 0);
                return (
                  <div key={idx} className="flex justify-between text-[11px] leading-tight">
                    <div className="w-1/2 pr-1">
                      <p className="font-semibold text-slate-900 truncate">
                        {item.productName}
                      </p>
                      <p className="text-[10px] text-slate-400">{item.productSku}</p>
                    </div>
                    <div className="w-1/4 text-center text-slate-600">
                      {item.quantity} x {Number(item.sellingPrice).toFixed(2)}
                    </div>
                    <div className="w-1/4 text-right font-medium text-slate-900">
                      {formatCurrency(lineTotal)}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Calculation Totals */}
            <div className="space-y-1.5 pb-3 border-b border-dashed border-slate-300 text-[11px]">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal:</span>
                <span>{formatCurrency(sale.subtotal)}</span>
              </div>

              {sale.discount > 0 && (
                <div className="flex justify-between text-rose-600">
                  <span>Discount:</span>
                  <span>- {formatCurrency(sale.discount)}</span>
                </div>
              )}

              {sale.taxAmount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Tax:</span>
                  <span>+ {formatCurrency(sale.taxAmount)}</span>
                </div>
              )}

              <div className="flex justify-between items-center text-sm font-black pt-1 border-t border-slate-200 text-slate-900">
                <span className="font-sans">GRAND TOTAL:</span>
                <span className="text-base text-indigo-700">
                  {formatCurrency(sale.grandTotal)}
                </span>
              </div>
            </div>

            {/* Payment Details */}
            <div className="space-y-1 pb-3 border-b border-dashed border-slate-300 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Mode:</span>
                <span className="font-bold text-slate-800">{actualPaymentMethod}</span>
              </div>

              {actualPaymentMethod === 'CASH' && (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Cash Tendered:</span>
                    <span>{formatCurrency(actualCashReceived)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-emerald-600">
                    <span>Change Returned:</span>
                    <span>{formatCurrency(actualChange)}</span>
                  </div>
                </>
              )}

              {transactionReference && (
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-500">Ref / Auth:</span>
                  <span className="font-mono">{transactionReference}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span className="text-slate-500">Status:</span>
                <span className="font-semibold text-emerald-600">
                  {sale.paymentStatus || 'PAID'}
                </span>
              </div>
            </div>

            {/* Receipt Footer */}
            <div className="text-center space-y-1 pt-1 text-[10px] text-slate-400 font-sans">
              <p className="font-semibold text-slate-600">
                {settings?.thankYouMessage || 'Thank you for shopping with us!'}
              </p>
              <p className="text-[9px] text-slate-400">
                Items once sold can be exchanged within 7 days with this bill.
              </p>
              <p className="text-[8px] text-slate-300 font-mono pt-1">
                *** End of Receipt ***
              </p>
            </div>
          </div>
        </div>

        {/* Modal Bottom Action (Hidden during print) */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200/50 rounded-xl transition"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center space-x-1.5 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-600/20 transition"
          >
            <Printer className="w-4 h-4" />
            <span>Print Receipt</span>
          </button>
        </div>
      </div>

      {/* Global Print Styles for Thermal Paper */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-receipt, #printable-receipt * {
            visibility: visible !important;
          }
          #printable-receipt {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 80mm !important;
            margin: 0 !important;
            padding: 8px !important;
            border: none !important;
            box-shadow: none !important;
            background: #fff !important;
            color: #000 !important;
          }
          @page {
            size: auto;
            margin: 0;
          }
        }
      `}</style>
    </div>
  );
};

export default ReceiptPreview;
