import apiClient from './apiClient';
import type { ApiResponse, InvoiceFullDetails } from '../types';

export const invoiceService = {
  /**
   * Fetches full structured JSON details for a sales invoice.
   */
  getSalesInvoice: async (id: number): Promise<InvoiceFullDetails> => {
    const response = await apiClient.get<ApiResponse<InvoiceFullDetails>>(`/invoices/sales/${id}`);
    return response.data.data;
  },

  /**
   * Downloads official JasperReports PDF for a sales invoice.
   */
  downloadSalesInvoicePdf: async (id: number, invoiceNumber?: string): Promise<void> => {
    const response = await apiClient.get(`/invoices/sales/${id}/pdf`, {
      responseType: 'blob',
    });

    let filename = invoiceNumber ? `sales_invoice_${invoiceNumber}.pdf` : `sales_invoice_${id}.pdf`;
    const disposition = response.headers['content-disposition'];
    if (disposition && disposition.includes('filename=')) {
      const match = disposition.match(/filename="?([^"]+)"?/);
      if (match?.[1]) {
        filename = match[1];
      }
    }

    const blob = new Blob([response.data as BlobPart], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.parentNode?.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  /**
   * Fetches full structured JSON details for a purchase invoice.
   */
  getPurchaseInvoice: async (id: number): Promise<InvoiceFullDetails> => {
    const response = await apiClient.get<ApiResponse<InvoiceFullDetails>>(`/invoices/purchases/${id}`);
    return response.data.data;
  },

  /**
   * Downloads official JasperReports PDF for a purchase invoice.
   */
  downloadPurchaseInvoicePdf: async (id: number, invoiceNumber?: string): Promise<void> => {
    const response = await apiClient.get(`/invoices/purchases/${id}/pdf`, {
      responseType: 'blob',
    });

    let filename = invoiceNumber ? `purchase_invoice_${invoiceNumber}.pdf` : `purchase_invoice_${id}.pdf`;
    const disposition = response.headers['content-disposition'];
    if (disposition && disposition.includes('filename=')) {
      const match = disposition.match(/filename="?([^"]+)"?/);
      if (match?.[1]) {
        filename = match[1];
      }
    }

    const blob = new Blob([response.data as BlobPart], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.parentNode?.removeChild(link);
    window.URL.revokeObjectURL(url);
  },
};

export default invoiceService;
