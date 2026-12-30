import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import invoiceService from '../../services/invoiceService';
import type { InvoiceFullDetails } from '../../types';
import { InvoiceView } from '../../components/invoice/InvoiceView';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorState } from '../../components/common/ErrorState';

export const PurchaseInvoicePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [invoice, setInvoice] = useState<InvoiceFullDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const fetchInvoice = async () => {
      if (!id) return;
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const data = await invoiceService.getPurchaseInvoice(Number(id));
        setInvoice(data);
      } catch (err: unknown) {
        const msg =
          (err as { message?: string })?.message ||
          'Failed to load purchase invoice details.';
        setErrorMessage(msg);
      } finally {
        setIsLoading(false);
      }
    };

    fetchInvoice();
  }, [id]);

  if (isLoading) {
    return (
      <div className="py-24">
        <LoadingSpinner message="Generating purchase invoice preview..." />
      </div>
    );
  }

  if (errorMessage || !invoice) {
    return (
      <div className="max-w-4xl mx-auto py-12">
        <ErrorState
          message={errorMessage || 'Purchase invoice not found.'}
          onRetry={() => navigate('/purchases')}
        />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto py-2">
      <InvoiceView
        invoice={invoice}
        onBack={() => navigate(`/purchases/${id}`)}
      />
    </div>
  );
};

export default PurchaseInvoicePage;
