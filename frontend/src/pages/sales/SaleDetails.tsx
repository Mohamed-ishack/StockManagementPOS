import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  User,
  Phone,
  FileText,
  DollarSign,
  Package,
  XCircle,
  Printer,
  Clock,
  ShieldCheck,
  Receipt,
  Download,
  ExternalLink,
} from 'lucide-react';
import saleService from '../../services/saleService';
import invoiceService from '../../services/invoiceService';
import type { SaleResponse, PaymentStatus, SaleStatus } from '../../types';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorState } from '../../components/common/ErrorState';
import Badge from '../../components/common/Badge';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate } from '../../utils';

export const SaleDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();

  const [sale, setSale] = useState<SaleResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState<boolean>(false);

  // Cancellation Modal state
  const [isCancelModalOpen, setIsCancelModalOpen] = useState<boolean>(false);
  const [cancelReason, setCancelReason] = useState<string>('');
  const [isCancelling, setIsCancelling] = useState<boolean>(false);

  useEffect(() => {
    const fetchSale = async () => {
      if (!id) return;
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const data = await saleService.getSaleById(Number(id));
        setSale(data);
      } catch (err: unknown) {
        const msg =
          (err as { message?: string })?.message ||
          'Failed to load sale invoice details.';
        setErrorMessage(msg);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSale();
  }, [id]);

  const handleCancel = async () => {
    if (!sale) return;
    setIsCancelling(true);
    try {
      const res = await saleService.cancelSale(
        sale.id,
        cancelReason.trim() || 'Voided by authorized manager'
      );
      success(`Sale invoice #${res.invoiceNumber} successfully voided and inventory restored.`);
      setSale(res);
      setIsCancelModalOpen(false);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to void sale invoice';
      toastError(msg);
    } finally {
      setIsCancelling(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!sale) return;
    setIsDownloadingPdf(true);
    try {
      await invoiceService.downloadSalesInvoicePdf(sale.id, sale.invoiceNumber);
      success(`PDF invoice #${sale.invoiceNumber} downloaded successfully!`);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to generate PDF invoice';
      toastError(msg);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const getPaymentStatusBadge = (status: PaymentStatus) => {
    switch (status) {
      case 'PAID':
        return <Badge variant="success">Paid</Badge>;
      case 'PARTIAL':
        return <Badge variant="warning">Partial</Badge>;
      case 'CREDIT':
      case 'PENDING':
        return <Badge variant="danger">{status}</Badge>;
      case 'REFUNDED':
        return <Badge variant="neutral">Refunded</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const getSaleStatusBadge = (status: SaleStatus) => {
    switch (status) {
      case 'COMPLETED':
        return <Badge variant="success">Completed</Badge>;
      case 'CONFIRMED':
        return <Badge variant="info">Confirmed</Badge>;
      case 'VOID':
        return <Badge variant="danger">Voided</Badge>;
      case 'DRAFT':
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="py-20">
        <LoadingSpinner message="Loading sale invoice details..." />
      </div>
    );
  }

  if (errorMessage || !sale) {
    return (
      <div className="max-w-4xl mx-auto py-12">
        <ErrorState
          message={errorMessage || 'Sale invoice not found.'}
          onRetry={() => navigate('/sales')}
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Top Header & Action Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/sales"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition"
            title="Back to Sales List"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight font-mono flex items-center gap-2">
                <Receipt className="w-6 h-6 text-indigo-600" />
                {sale.invoiceNumber}
              </h1>
              {getSaleStatusBadge(sale.status)}
              {getPaymentStatusBadge(sale.paymentStatus)}
            </div>
            <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              Billed on: {formatDate(sale.saleDate)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to={`/sales/${sale.id}/invoice`}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200/80 rounded-xl hover:bg-indigo-100 transition shadow-xs"
          >
            <ExternalLink className="w-4 h-4 text-indigo-600" />
            View Tax Invoice
          </Link>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isDownloadingPdf}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-50 rounded-xl shadow-xs transition"
          >
            {isDownloadingPdf ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Generating PDF...
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                Download PDF (Jasper)
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 shadow-xs transition"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            Print
          </button>

          {sale.status !== 'VOID' && (
            <button
              type="button"
              onClick={() => setIsCancelModalOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100 transition"
            >
              <XCircle className="w-4 h-4" />
              Void Sale
            </button>
          )}
        </div>
      </div>

      {/* Grid: Customer Card, Invoice Summary & Payment Info */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Customer Card */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <User className="w-4 h-4 text-indigo-600" />
            Customer Details
          </h2>

          <div className="space-y-2 text-sm">
            <div className="font-bold text-base text-slate-900">{sale.customerName}</div>
            {sale.customerPhone && (
              <div className="flex items-center gap-2 text-slate-600 text-xs">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-mono">{sale.customerPhone}</span>
              </div>
            )}
            <div className="pt-2 text-xs text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              Registered Customer Profile
            </div>
          </div>
        </div>

        {/* Invoice Financial Summary */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-600" />
            Invoice Breakdown
          </h2>

          <div className="space-y-2 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span className="font-semibold text-slate-800">
                {formatCurrency(sale.subtotal)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Discount:</span>
              <span className="font-semibold text-emerald-600">
                - {formatCurrency(sale.discount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Tax (GST):</span>
              <span className="font-semibold text-slate-800">
                + {formatCurrency(sale.taxAmount)}
              </span>
            </div>
            <div className="pt-2 border-t border-slate-100 flex justify-between font-bold text-sm text-slate-900">
              <span>Grand Total:</span>
              <span className="text-indigo-600 font-extrabold">
                {formatCurrency(sale.grandTotal)}
              </span>
            </div>
          </div>
        </div>

        {/* Payment & Settlement Summary */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-emerald-600" />
            Payment Status
          </h2>

          <div className="space-y-2 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Amount Paid:</span>
              <span className="font-semibold text-emerald-600">
                {formatCurrency(sale.paidAmount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Balance Due:</span>
              <span className="font-bold text-rose-600">
                {formatCurrency(sale.dueAmount)}
              </span>
            </div>
            <div className="pt-2 border-t border-slate-100 text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Recorded {formatDate(sale.createdAt)}
            </div>
          </div>
        </div>
      </div>

      {/* Sale Items Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-bold text-slate-800 text-sm flex items-center gap-2">
            <Package className="w-4 h-4 text-indigo-600" />
            Billed Items ({sale.items.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-3 text-center">Quantity</th>
                <th className="py-3 px-3 text-right">Selling Price</th>
                <th className="py-3 px-3 text-right">Discount</th>
                <th className="py-3 px-3 text-right">Tax (%)</th>
                <th className="py-3 px-4 text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sale.items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/50">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-900">{item.productName}</div>
                    <div className="text-slate-400 font-mono text-[11px]">
                      SKU: {item.productSku}
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-center font-bold text-slate-800">
                    {item.quantity}
                  </td>
                  <td className="py-3.5 px-3 text-right font-medium text-slate-700">
                    {formatCurrency(item.sellingPrice)}
                  </td>
                  <td className="py-3.5 px-3 text-right text-emerald-600">
                    {formatCurrency(item.discount)}
                  </td>
                  <td className="py-3.5 px-3 text-right text-slate-600">
                    {item.taxPercentage}%
                  </td>
                  <td className="py-3.5 px-4 text-right font-bold text-slate-900">
                    {formatCurrency(item.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Void Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isCancelModalOpen}
        title="Void Sale Invoice"
        message={`Are you sure you want to void invoice #${sale.invoiceNumber}? This will restore all sold items back into warehouse stock and reverse any ledger balances.`}
        confirmLabel="Confirm Void"
        isDestructive={true}
        isLoading={isCancelling}
        onConfirm={handleCancel}
        onCancel={() => {
          setIsCancelModalOpen(false);
          setCancelReason('');
        }}
      />
    </div>
  );
};

export default SaleDetails;
