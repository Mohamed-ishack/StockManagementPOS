import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import RecordPaymentModal from '../../pages/payments/RecordPaymentModal';
import PaymentDetailModal from '../../pages/payments/PaymentDetailModal';
import RefundModal from '../../pages/payments/RefundModal';
import type { PaymentResponse } from '../../types';

// Mock ToastContext
vi.mock('../../context/ToastContext', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  }),
}));

// Mock AuthContext
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 1, username: 'admin', role: 'ADMIN' },
    hasRole: (role: string) => role === 'ADMIN',
  }),
}));

// Mock Services
vi.mock('../../services/paymentService', () => ({
  default: {
    recordPayment: vi.fn(),
    getCustomerOutstanding: vi.fn().mockResolvedValue({
      entityType: 'CUSTOMER',
      entityId: 1,
      entityIdentifier: 'Reliance Superstores',
      totalAmount: 125000,
      totalPaid: 100000,
      totalReturns: 5000,
      outstandingBalance: 20000,
      paymentStatus: 'PARTIAL',
    }),
    getSupplierOutstanding: vi.fn().mockResolvedValue({
      entityType: 'SUPPLIER',
      entityId: 1,
      entityIdentifier: 'Global Imports',
      totalAmount: 80000,
      totalPaid: 60000,
      totalReturns: 0,
      outstandingBalance: 20000,
      paymentStatus: 'PARTIAL',
    }),
    refundPayment: vi.fn(),
  },
  paymentService: {
    recordPayment: vi.fn(),
    getCustomerOutstanding: vi.fn(),
    getSupplierOutstanding: vi.fn(),
    refundPayment: vi.fn(),
  },
}));

vi.mock('../../services/customerService', () => ({
  default: {
    getAllCustomers: vi.fn().mockResolvedValue([
      { id: 1, name: 'Reliance Superstores', phone: '+91 98765 43210', currentBalance: 20000, active: true },
    ]),
  },
}));

vi.mock('../../services/purchaseService', () => ({
  default: {
    getSuppliers: vi.fn().mockResolvedValue([
      { id: 1, name: 'Global Imports', phone: '+91 91234 56789', active: true },
    ]),
    getPurchases: vi.fn().mockResolvedValue({ content: [] }),
  },
}));

vi.mock('../../services/saleService', () => ({
  default: {
    getSales: vi.fn().mockResolvedValue({ content: [] }),
  },
}));

const mockPayment: PaymentResponse = {
  id: 101,
  paymentNumber: 'PAY-2026-000101',
  paymentMethod: 'UPI',
  amount: 15000,
  paymentDate: '2026-10-14',
  referenceType: 'CUSTOMER_BALANCE',
  referenceId: 1,
  referenceLabel: 'Customer Balance: Reliance Superstores',
  status: 'PAID',
  transactionId: 'UPI-98765432100',
  notes: 'Quarterly clearance payment',
  createdBy: 'System Administrator',
  active: true,
  createdAt: '2026-10-14T10:00:00',
};

describe('RecordPaymentModal Component', () => {
  it('renders modal with reference types and amount inputs', () => {
    render(
      <RecordPaymentModal
        isOpen={true}
        onClose={vi.fn()}
        onPaymentRecorded={vi.fn()}
      />
    );

    expect(screen.getByText(/Receive Payment \(Inflow\)/i)).toBeInTheDocument();
    expect(screen.getByText('Customer')).toBeInTheDocument();
    expect(screen.getByText('Supplier')).toBeInTheDocument();
    expect(screen.getByText('Sale Invoice')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('0.00')).toBeInTheDocument();
  });
});

describe('PaymentDetailModal Component', () => {
  it('renders payment details and receipt information', () => {
    const handleRefund = vi.fn();

    render(
      <PaymentDetailModal
        isOpen={true}
        payment={mockPayment}
        onClose={vi.fn()}
        onOpenRefund={handleRefund}
      />
    );

    expect(screen.getByText('PAY-2026-000101')).toBeInTheDocument();
    expect(screen.getByText('UPI')).toBeInTheDocument();
    expect(screen.getByText('UPI-98765432100')).toBeInTheDocument();
    expect(screen.getByText(/Quarterly clearance payment/i)).toBeInTheDocument();
    expect(screen.getByText('Refund Payment')).toBeInTheDocument();
  });
});

describe('RefundModal Component', () => {
  it('renders refund confirmation with reason input', () => {
    render(
      <RefundModal
        isOpen={true}
        payment={mockPayment}
        onClose={vi.fn()}
        onRefundCompleted={vi.fn()}
      />
    );

    expect(screen.getByText('Refund Payment')).toBeInTheDocument();
    expect(screen.getByText(/Financial Reversal Warning/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/e\.g\. Order cancellation/i)).toBeInTheDocument();
    expect(screen.getByText('Confirm Refund')).toBeInTheDocument();
  });
});
