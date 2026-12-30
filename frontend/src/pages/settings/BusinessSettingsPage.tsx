import React, { useEffect, useState } from 'react';
import {
  Building2,
  Receipt,
  Save,
  Sparkles,
  Eye,
  ImageIcon,
  Coins,
} from 'lucide-react';
import settingsService from '../../services/settingsService';
import type { BusinessSettingsFormData } from '../../types';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorState } from '../../components/common/ErrorState';
import { useToast } from '../../context/ToastContext';

export const BusinessSettingsPage: React.FC = () => {
  const { success, error: toastError } = useToast();

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [formData, setFormData] = useState<BusinessSettingsFormData>({
    companyName: '',
    logoUrl: '',
    address: '',
    phone: '',
    email: '',
    currencyCode: 'INR',
    currencySymbol: '₹',
    taxEnabled: true,
    taxName: 'GST',
    defaultTaxRate: 18.0,
    taxIdentificationNumber: '',
    invoicePrefix: 'INV-',
    purchasePrefix: 'PO-',
    invoiceFooter: 'Authorized Signatory. Computer generated invoice.',
    thankYouMessage: 'Thank you for your business! Please visit us again.',
    termsAndConditions: '1. Goods once sold will only be replaced as per company warranty terms.\n2. All disputes subject to local jurisdiction.',
    defaultPaymentMethod: 'CASH',
    lowStockThreshold: 10,
  });

  const loadSettings = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await settingsService.getSettings();
      setFormData({
        companyName: data.companyName || data.businessName || '',
        logoUrl: data.logoUrl || data.businessLogo || '',
        address: data.address || '',
        phone: data.phone || '',
        email: data.email || '',
        currencyCode: data.currencyCode || 'INR',
        currencySymbol: data.currencySymbol || '₹',
        taxEnabled: data.taxEnabled ?? true,
        taxName: data.taxName || 'GST',
        defaultTaxRate: data.defaultTaxRate || 0,
        taxIdentificationNumber: data.taxIdentificationNumber || data.gstNumber || '',
        invoicePrefix: data.invoicePrefix || 'INV-',
        purchasePrefix: data.purchasePrefix || 'PO-',
        invoiceFooter: data.invoiceFooter || 'Authorized Signatory. Computer generated invoice.',
        thankYouMessage: data.thankYouMessage || '',
        termsAndConditions: data.termsAndConditions || '',
        defaultPaymentMethod: data.defaultPaymentMethod || 'CASH',
        lowStockThreshold: data.lowStockThreshold ?? 10,
      });
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to load business settings';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else if (name === 'defaultTaxRate') {
      setFormData((prev) => ({ ...prev, [name]: parseFloat(value) || 0 }));
    } else if (name === 'lowStockThreshold') {
      setFormData((prev) => ({ ...prev, [name]: parseInt(value, 10) || 0 }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.companyName.trim()) {
      toastError('Business name is required.');
      return;
    }

    setIsSaving(true);
    try {
      const updated = await settingsService.updateSettings(formData);
      setFormData({
        companyName: updated.companyName || updated.businessName || '',
        logoUrl: updated.logoUrl || updated.businessLogo || '',
        address: updated.address || '',
        phone: updated.phone || '',
        email: updated.email || '',
        currencyCode: updated.currencyCode || 'INR',
        currencySymbol: updated.currencySymbol || '₹',
        taxEnabled: updated.taxEnabled ?? true,
        taxName: updated.taxName || 'GST',
        defaultTaxRate: updated.defaultTaxRate || 0,
        taxIdentificationNumber: updated.taxIdentificationNumber || updated.gstNumber || '',
        invoicePrefix: updated.invoicePrefix || 'INV-',
        purchasePrefix: updated.purchasePrefix || 'PO-',
        invoiceFooter: updated.invoiceFooter || '',
        thankYouMessage: updated.thankYouMessage || '',
        termsAndConditions: updated.termsAndConditions || '',
        defaultPaymentMethod: updated.defaultPaymentMethod || 'CASH',
        lowStockThreshold: updated.lowStockThreshold ?? 10,
      });
      success('Business settings and invoice preferences saved successfully!');
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Failed to update business settings';
      toastError(msg);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-24">
        <LoadingSpinner message="Loading enterprise business settings..." />
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="max-w-4xl mx-auto py-12">
        <ErrorState message={errorMessage} onRetry={loadSettings} />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Building2 className="w-7 h-7 text-indigo-600" />
              Business Settings
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
              Admin Only
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Centrally manage company branding, tax rules, invoice footers, and operational thresholds.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Settings Form (2 Columns) */}
        <form onSubmit={handleSubmit} className="lg:col-span-2 space-y-6">
          {/* 1. Business Profile & Branding Card */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Building2 className="w-5 h-5 text-indigo-600" />
              <h2 className="text-base font-bold text-slate-900">
                Business Profile & Branding
              </h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Business Name *
                </label>
                <input
                  type="text"
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleChange}
                  required
                  placeholder="e.g. Apex Global Solutions Ltd"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Business Logo URL
                </label>
                <div className="flex gap-3">
                  <div className="relative flex-1">
                    <ImageIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="url"
                      name="logoUrl"
                      value={formData.logoUrl || ''}
                      onChange={handleChange}
                      placeholder="https://example.com/logo.png"
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                    />
                  </div>
                  {formData.logoUrl && (
                    <div className="w-10 h-10 rounded-xl border border-slate-200 bg-white p-1 flex items-center justify-center shrink-0 shadow-2xs">
                      <img
                        src={formData.logoUrl}
                        alt="Preview"
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    </div>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  URL to your company logo; automatically rendered on print invoices.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Address
                </label>
                <textarea
                  name="address"
                  value={formData.address || ''}
                  onChange={handleChange}
                  rows={2}
                  placeholder="e.g. 100 Industrial Area, Phase II, Bengaluru, Karnataka 560001"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Phone
                  </label>
                  <input
                    type="text"
                    name="phone"
                    value={formData.phone || ''}
                    onChange={handleChange}
                    placeholder="+91 98765 43210"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email || ''}
                    onChange={handleChange}
                    placeholder="billing@company.com"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  GST Number (GSTIN)
                </label>
                <input
                  type="text"
                  name="taxIdentificationNumber"
                  value={formData.taxIdentificationNumber || ''}
                  onChange={handleChange}
                  placeholder="e.g. 29ABCDE1234F1Z5"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition uppercase"
                />
              </div>
            </div>
          </div>

          {/* 2. Currency, Tax & Operational Rules */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Coins className="w-5 h-5 text-indigo-600" />
              <h2 className="text-base font-bold text-slate-900">
                Currency, Tax & Operations
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Currency Symbol *
                </label>
                <input
                  type="text"
                  name="currencySymbol"
                  value={formData.currencySymbol}
                  onChange={handleChange}
                  required
                  placeholder="₹"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Currency Code *
                </label>
                <input
                  type="text"
                  name="currencyCode"
                  value={formData.currencyCode}
                  onChange={handleChange}
                  required
                  placeholder="INR"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Tax Label
                </label>
                <input
                  type="text"
                  name="taxName"
                  value={formData.taxName || 'GST'}
                  onChange={handleChange}
                  placeholder="GST / VAT"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Default Tax Rate (%)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  name="defaultTaxRate"
                  value={formData.defaultTaxRate}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Default Payment Method
                </label>
                <select
                  name="defaultPaymentMethod"
                  value={formData.defaultPaymentMethod || 'CASH'}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                >
                  <option value="CASH">CASH (Physical Cash)</option>
                  <option value="UPI">UPI (Instant Digital Transfer)</option>
                  <option value="CARD">CARD (Credit / Debit)</option>
                  <option value="BANK_TRANSFER">BANK TRANSFER (NEFT / RTGS)</option>
                  <option value="CREDIT">CREDIT (Customer On-Account)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Low Stock Default Threshold
                </label>
                <input
                  type="number"
                  min="0"
                  name="lowStockThreshold"
                  value={formData.lowStockThreshold ?? 10}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Used as default safety minimum stock across the product catalog.
                </p>
              </div>
            </div>
          </div>

          {/* 3. Invoice Numbering & Footers */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Receipt className="w-5 h-5 text-indigo-600" />
              <h2 className="text-base font-bold text-slate-900">
                Invoice Prefixes & Footers
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Invoice Prefix
                </label>
                <input
                  type="text"
                  name="invoicePrefix"
                  value={formData.invoicePrefix || ''}
                  onChange={handleChange}
                  placeholder="INV-"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Purchase Order Prefix
                </label>
                <input
                  type="text"
                  name="purchasePrefix"
                  value={formData.purchasePrefix || ''}
                  onChange={handleChange}
                  placeholder="PO-"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Invoice Footer Text
                </label>
                <input
                  type="text"
                  name="invoiceFooter"
                  value={formData.invoiceFooter || ''}
                  onChange={handleChange}
                  placeholder="Authorized Signatory. Computer generated invoice."
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Thank You Message
                </label>
                <input
                  type="text"
                  name="thankYouMessage"
                  value={formData.thankYouMessage || ''}
                  onChange={handleChange}
                  placeholder="Thank you for your business! Please visit us again."
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Terms and Conditions
                </label>
                <textarea
                  name="termsAndConditions"
                  value={formData.termsAndConditions || ''}
                  onChange={handleChange}
                  rows={3}
                  placeholder="1. Goods once sold will only be replaced as per warranty terms."
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition resize-none font-mono text-xs"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-50 rounded-xl shadow-sm transition"
            >
              {isSaving ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving Settings...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Save Business Settings
                </>
              )}
            </button>
          </div>
        </form>

        {/* Live Preview Card */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-4 sticky top-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Live Invoice Preview
                </h3>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                Dynamic
              </span>
            </div>

            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-4 text-xs font-sans">
              {/* Header with logo or initial */}
              <div className="border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2.5 mb-1">
                  {formData.logoUrl ? (
                    <img
                      src={formData.logoUrl}
                      alt="Logo"
                      className="w-8 h-8 rounded-lg object-contain bg-white border border-slate-200 p-0.5"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="w-7 h-7 rounded bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
                      {formData.companyName ? formData.companyName.charAt(0).toUpperCase() : 'B'}
                    </div>
                  )}
                  <h4 className="font-bold text-slate-900 text-sm truncate">
                    {formData.companyName || 'Business Name'}
                  </h4>
                </div>

                <p className="text-slate-500 text-[11px] leading-tight">
                  {formData.address || 'Business Address here'}
                </p>

                <div className="text-slate-500 text-[11px] mt-1 space-x-2">
                  <span>Tel: {formData.phone || 'Phone'}</span>
                  <span>Email: {formData.email || 'Email'}</span>
                </div>

                {formData.taxIdentificationNumber && (
                  <p className="font-mono text-[10px] font-semibold text-slate-700 mt-1">
                    GSTIN: {formData.taxIdentificationNumber}
                  </p>
                )}
              </div>

              {/* Sample metadata */}
              <div className="flex justify-between items-center text-[11px] text-slate-600">
                <div>
                  <span className="text-slate-400">Sample No: </span>
                  <span className="font-mono font-bold">{formData.invoicePrefix || 'INV-'}00123</span>
                </div>
                <div>
                  <span className="text-slate-400">Currency: </span>
                  <span className="font-bold">{formData.currencySymbol} ({formData.currencyCode})</span>
                </div>
              </div>

              <div className="flex justify-between items-center text-[11px] text-slate-600">
                <div>
                  <span className="text-slate-400">Pay Method: </span>
                  <span className="font-semibold text-slate-800">{formData.defaultPaymentMethod}</span>
                </div>
                <div>
                  <span className="text-slate-400">Min Stock: </span>
                  <span className="font-mono font-semibold">{formData.lowStockThreshold} units</span>
                </div>
              </div>

              {/* Sample Table */}
              <div className="border-t border-b border-slate-200 py-2">
                <div className="flex justify-between text-[11px] text-slate-400 font-bold uppercase">
                  <span>Item</span>
                  <span>Tax ({formData.defaultTaxRate}%)</span>
                  <span>Total</span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-700 py-1 font-mono">
                  <span>Sample Item</span>
                  <span>{formData.currencySymbol}180.00</span>
                  <span className="font-bold">{formData.currencySymbol}1,180.00</span>
                </div>
              </div>

              {/* Footer Preview */}
              <div className="space-y-1.5 pt-1">
                {formData.thankYouMessage && (
                  <p className="italic text-slate-600 text-[11px]">
                    "{formData.thankYouMessage}"
                  </p>
                )}
                {formData.invoiceFooter && (
                  <p className="text-slate-500 text-[10px] font-medium">
                    {formData.invoiceFooter}
                  </p>
                )}
                {formData.termsAndConditions && (
                  <div>
                    <span className="font-bold text-slate-500 text-[10px] uppercase">
                      Terms:
                    </span>
                    <p className="text-slate-400 text-[10px] whitespace-pre-line leading-tight">
                      {formData.termsAndConditions}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-indigo-50/60 rounded-xl p-3 border border-indigo-100 flex items-start gap-2 text-xs text-indigo-900">
              <Sparkles className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
              <p>
                Settings are authoritative and read directly by <strong>Invoices</strong>, <strong>POS Billing</strong>, and the <strong>JasperReports PDF engine</strong>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BusinessSettingsPage;
