import React, { useState } from 'react';
import {
  Printer,
  Download,
  ArrowLeft,
  Mail,
  Phone,
  FileText,
  Calendar,
  CreditCard,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import type { InvoiceFullDetails } from '../../types';
import invoiceService from '../../services/invoiceService';
import { useToast } from '../../context/ToastContext';

interface InvoiceViewProps {
  invoice: InvoiceFullDetails;
  onBack?: () => void;
  showActions?: boolean;
}

export const InvoiceView: React.FC<InvoiceViewProps> = ({
  invoice,
  onBack,
  showActions = true,
}) => {
  const { success, error: toastError } = useToast();
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const formatCurrency = (val?: number | null) => {
    const num = val ?? 0;
    return `${invoice.currencySymbol || '₹'}${Number(num).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    try {
      if (invoice.invoiceType === 'SALES') {
        // Extract invoice ID or use invoice number
        // Backend takes reference ID; if not in invoice, pass ID or from parent
        await invoiceService.downloadSalesInvoicePdf(
          // we use the route ID or numeric part
          Number(invoice.invoiceNumber.replace(/\D/g, '')) || 1,
          invoice.invoiceNumber
        );
      } else {
        await invoiceService.downloadPurchaseInvoicePdf(
          Number(invoice.invoiceNumber.replace(/\D/g, '')) || 1,
          invoice.invoiceNumber
        );
      }
      success('JasperReports PDF generated and downloaded successfully!');
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to download PDF invoice';
      toastError(msg);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const isSales = invoice.invoiceType === 'SALES';

  return (
    <div className="space-y-6">
      {/* Action Toolbar (hidden during window.print) */}
      {showActions && (
        <div className="no-print flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center gap-3">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition"
                title="Go Back"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                {invoice.invoiceTitle || (isSales ? 'Sales Tax Invoice' : 'Purchase Invoice')}
              </h2>
              <p className="text-xs text-slate-500">
                Official document format configured by Business Settings
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={handlePrint}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 active:bg-slate-100 shadow-xs transition"
            >
              <Printer className="w-4 h-4 text-slate-600" />
              Print Invoice
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-50 rounded-xl shadow-xs transition"
            >
              {isDownloadingPdf ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Generating Jasper PDF...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Download PDF (Jasper)
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Main Invoice Sheet (Standard A4 Print Layout) */}
      <div className="invoice-container bg-white border border-slate-200/90 rounded-2xl p-8 sm:p-12 shadow-sm font-sans max-w-4xl mx-auto print:p-0 print:border-none print:shadow-none print:max-w-none">
        {/* Top Header: Business Metadata & Invoice Meta */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-6 pb-8 border-b border-slate-200">
          {/* Left: Business Info */}
          <div className="space-y-1.5 max-w-md">
            <div className="flex items-center gap-3">
              {invoice.businessLogo ? (
                <img
                  src={invoice.businessLogo}
                  alt={invoice.businessName}
                  className="w-12 h-12 object-contain rounded-xl border border-slate-200 bg-white p-1 shadow-2xs"
                  onError={(e) => {
                    // Fallback on image load error
                    e.currentTarget.style.display = 'none';
                  }}
                />
              ) : (
                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-lg shadow-xs">
                  {invoice.businessName ? invoice.businessName.charAt(0).toUpperCase() : 'B'}
                </div>
              )}
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                {invoice.businessName || 'Business Name'}
              </h1>
            </div>

            {invoice.businessAddress && (
              <p className="text-xs text-slate-600 leading-relaxed pt-1 whitespace-pre-line">
                {invoice.businessAddress}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-y-1 gap-x-4 pt-1 text-xs text-slate-600">
              {invoice.businessPhone && (
                <span className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {invoice.businessPhone}
                </span>
              )}
              {invoice.businessEmail && (
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  {invoice.businessEmail}
                </span>
              )}
            </div>

            {invoice.businessGst && (
              <div className="pt-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold bg-slate-100 text-slate-800 rounded-lg border border-slate-200">
                  <span className="text-slate-500 font-medium">GSTIN:</span> {invoice.businessGst}
                </span>
              </div>
            )}
          </div>

          {/* Right: Invoice Type & Number & Date */}
          <div className="sm:text-right space-y-2">
            <div className="inline-block px-3 py-1 rounded-lg text-xs font-extrabold uppercase tracking-widest bg-indigo-50 text-indigo-700 border border-indigo-200/60 print:border-slate-300">
              {invoice.invoiceTitle || (isSales ? 'TAX INVOICE' : 'PURCHASE INVOICE')}
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Invoice No</p>
              <p className="text-xl font-black font-mono text-slate-900 tracking-tight">
                {invoice.invoiceNumber}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Invoice Date</p>
              <p className="text-sm font-semibold text-slate-800 flex items-center sm:justify-end gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                {invoice.invoiceDate}
              </p>
            </div>

            {invoice.paymentStatus && (
              <div className="pt-1">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    invoice.paymentStatus === 'PAID'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : invoice.paymentStatus === 'PARTIAL'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {invoice.paymentStatus === 'PAID' ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    <Clock className="w-3 h-3" />
                  )}
                  {invoice.paymentStatus}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Customer / Supplier Details Card */}
        <div className="py-6 border-b border-slate-200">
          <div className="bg-slate-50/70 rounded-xl p-5 border border-slate-200/80">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              {invoice.partyType || (isSales ? 'BILL TO (CUSTOMER)' : 'VENDOR (SUPPLIER)')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {invoice.partyName || 'N/A'}
                </h3>
                {invoice.partyAddress && (
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed whitespace-pre-line">
                    {invoice.partyAddress}
                  </p>
                )}
              </div>
              <div className="space-y-1 text-xs text-slate-600 sm:text-right">
                {invoice.partyPhone && (
                  <p>
                    <span className="font-semibold text-slate-700">Phone: </span>
                    <span className="font-mono">{invoice.partyPhone}</span>
                  </p>
                )}
                {invoice.partyEmail && (
                  <p>
                    <span className="font-semibold text-slate-700">Email: </span>
                    {invoice.partyEmail}
                  </p>
                )}
                {invoice.partyGst && (
                  <p>
                    <span className="font-semibold text-slate-700">GSTIN: </span>
                    <span className="font-mono font-bold text-slate-900">{invoice.partyGst}</span>
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Itemized Table */}
        <div className="py-6">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-slate-200 text-xs font-bold text-slate-600 uppercase tracking-wider">
                  <th className="py-3 px-3 w-10 text-center">#</th>
                  <th className="py-3 px-3">Item & Description</th>
                  <th className="py-3 px-3">SKU</th>
                  <th className="py-3 px-3 text-right">Qty</th>
                  <th className="py-3 px-3 text-right">Rate</th>
                  <th className="py-3 px-3 text-right">Discount</th>
                  <th className="py-3 px-3 text-right">Tax (%)</th>
                  <th className="py-3 px-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {invoice.items && invoice.items.length > 0 ? (
                  invoice.items.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50 print:hover:bg-transparent">
                      <td className="py-3.5 px-3 text-xs text-slate-400 text-center font-mono">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="font-bold text-slate-900">{item.productName}</span>
                      </td>
                      <td className="py-3.5 px-3 text-xs font-mono text-slate-500">
                        {item.sku || '-'}
                      </td>
                      <td className="py-3.5 px-3 text-right font-semibold text-slate-800">
                        {item.quantity}
                      </td>
                      <td className="py-3.5 px-3 text-right text-slate-700 font-mono">
                        {formatCurrency(item.rate)}
                      </td>
                      <td className="py-3.5 px-3 text-right text-slate-700 font-mono">
                        {formatCurrency(item.discount)}
                      </td>
                      <td className="py-3.5 px-3 text-right text-slate-700 font-mono">
                        {item.tax ? `${item.tax}%` : '0%'}
                      </td>
                      <td className="py-3.5 px-3 text-right font-bold text-slate-900 font-mono">
                        {formatCurrency(item.total)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400 italic">
                      No items found on this invoice.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bottom Section: Payment Breakdown & Financial Totals */}
        <div className="pt-4 pb-8 border-t border-slate-200">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            {/* Payment Summary */}
            <div className="bg-slate-50/80 rounded-xl p-5 border border-slate-200 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-slate-500" />
                Payment Information
              </h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-slate-600">Payment Method:</span>
                  <span className="font-bold text-slate-800">
                    {invoice.paymentMethod || 'CASH'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-600">Paid Amount:</span>
                  <span className="font-mono font-bold text-emerald-600">
                    {formatCurrency(invoice.paidAmount)}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                  <span className="font-semibold text-slate-700">Balance:</span>
                  <span
                    className={`font-mono font-bold ${
                      (invoice.balance ?? 0) > 0 ? 'text-rose-600' : 'text-slate-800'
                    }`}
                  >
                    {formatCurrency(invoice.balance)}
                  </span>
                </div>
              </div>
            </div>

            {/* Financial Summary Calculation */}
            <div className="space-y-2 text-sm">
              <div className="flex justify-between items-center text-slate-600 py-1">
                <span>Subtotal:</span>
                <span className="font-mono font-semibold text-slate-800">
                  {formatCurrency(invoice.subtotal)}
                </span>
              </div>
              <div className="flex justify-between items-center text-slate-600 py-1">
                <span>Total Discount:</span>
                <span className="font-mono font-semibold text-rose-600">
                  - {formatCurrency(invoice.discount)}
                </span>
              </div>
              <div className="flex justify-between items-center text-slate-600 py-1">
                <span>Tax Amount:</span>
                <span className="font-mono font-semibold text-slate-800">
                  + {formatCurrency(invoice.taxAmount)}
                </span>
              </div>
              <div className="flex justify-between items-center pt-3 border-t-2 border-slate-900 text-lg font-black text-slate-900">
                <span>Grand Total:</span>
                <span className="font-mono text-indigo-700">
                  {formatCurrency(invoice.grandTotal)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Invoice Footer: Thank you message & Terms & Conditions */}
        <div className="pt-6 border-t border-slate-200 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
            <div className="space-y-3">
              {invoice.thankYouMessage && (
                <div className="text-sm font-semibold text-slate-800 italic">
                  "{invoice.thankYouMessage}"
                </div>
              )}

              {invoice.invoiceFooter && (
                <p className="text-xs font-medium text-slate-600">
                  {invoice.invoiceFooter}
                </p>
              )}

              {invoice.termsAndConditions && (
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Terms & Conditions
                  </p>
                  <p className="text-xs text-slate-500 whitespace-pre-line leading-relaxed">
                    {invoice.termsAndConditions}
                  </p>
                </div>
              )}
            </div>

            {/* Signatory Stamp Line */}
            <div className="text-right sm:text-right pt-4">
              <div className="inline-block text-center border-t border-slate-400 pt-2 px-8 min-w-[200px]">
                <p className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Authorized Signatory
                </p>
                <p className="text-[10px] text-slate-400">{invoice.businessName}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvoiceView;
