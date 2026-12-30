import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import ReturnDetailModal from '../../pages/returns/ReturnDetailModal';
import CreateSalesReturnModal from '../../pages/returns/CreateSalesReturnModal';
import type { SalesReturnResponse, PurchaseReturnResponse } from '../../types';

// Mock ToastContext
vi.mock('../../context/ToastContext', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  }),
}));

// Mock services
vi.mock('../../services/saleService', () => ({
  saleService: {
    getSales: vi.fn().mockResolvedValue({ content: [] }),
    getSaleById: vi.fn(),
  },
  default: {
    getSales: vi.fn().mockResolvedValue({ content: [] }),
    getSaleById: vi.fn(),
  },
}));

const mockSalesReturn: SalesReturnResponse = {
  id: 1,
  returnNumber: 'SR-2026-001',
  saleId: 10,
  saleInvoiceNumber: 'INV-2026-101',
  customerId: 5,
  customerName: 'John Doe',
  returnDate: '2026-01-10',
  totalAmount: 1500,
  status: 'COMPLETED',
  reason: 'Defective screen',
  createdAt: '2026-01-10T12:00:00',
  items: [
    {
      id: 1,
      productId: 101,
      productSku: 'SKU-ELEC-1',
      productName: 'Gaming Monitor',
      quantity: 1,
      unitPrice: 1500,
      total: 1500,
      action: 'RESTOCK',
    },
  ],
};

const mockPurchaseReturn: PurchaseReturnResponse = {
  id: 2,
  returnNumber: 'PR-2026-002',
  purchaseId: 20,
  purchaseInvoiceNumber: 'PINV-2026-202',
  supplierId: 8,
  supplierName: 'Tech Supplies Ltd',
  returnDate: '2026-01-11',
  totalAmount: 2400,
  status: 'APPROVED',
  createdAt: '2026-01-11T14:00:00',
  items: [
    {
      id: 2,
      productId: 102,
      productSku: 'SKU-RAM-16',
      productName: '16GB DDR5 RAM',
      quantity: 2,
      unitPrice: 1200,
      total: 2400,
    },
  ],
};

describe('ReturnDetailModal Component', () => {
  it('renders sales return details, customer name, and item breakdown', () => {
    render(
      <ReturnDetailModal
        isOpen={true}
        type="sales"
        salesReturn={mockSalesReturn}
        purchaseReturn={null}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText('SR-2026-001')).toBeInTheDocument();
    expect(screen.getByText('INV-2026-101')).toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('Gaming Monitor')).toBeInTheDocument();
    expect(screen.getByText('Defective screen')).toBeInTheDocument();
  });

  it('renders purchase return details and supplier name', () => {
    render(
      <ReturnDetailModal
        isOpen={true}
        type="purchases"
        salesReturn={null}
        purchaseReturn={mockPurchaseReturn}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText('PR-2026-002')).toBeInTheDocument();
    expect(screen.getByText('PINV-2026-202')).toBeInTheDocument();
    expect(screen.getByText('Tech Supplies Ltd')).toBeInTheDocument();
    expect(screen.getByText('16GB DDR5 RAM')).toBeInTheDocument();
  });
});

describe('CreateSalesReturnModal Component', () => {
  it('renders sales return modal with form controls', () => {
    render(
      <CreateSalesReturnModal
        isOpen={true}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );

    expect(screen.getByText('Process Customer Sales Return')).toBeInTheDocument();
    expect(screen.getByText(/Choose Sale Invoice to Return/i)).toBeInTheDocument();
  });
});
