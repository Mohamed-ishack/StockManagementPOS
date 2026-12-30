import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import CustomerModal from '../../pages/customers/CustomerModal';
import CustomerDetailModal from '../../pages/customers/CustomerDetailModal';
import type { Customer } from '../../types';

// Mock ToastContext
vi.mock('../../context/ToastContext', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  }),
}));

// Mock customerService
vi.mock('../../services/customerService', () => ({
  default: {
    getCustomerSalesHistory: vi.fn().mockResolvedValue({
      content: [],
      totalElements: 0,
      totalPages: 0,
      number: 0,
      size: 5,
      first: true,
      last: true,
    }),
    createCustomer: vi.fn(),
    updateCustomer: vi.fn(),
    toggleStatus: vi.fn(),
    deleteCustomer: vi.fn(),
  },
  customerService: {
    getCustomerSalesHistory: vi.fn().mockResolvedValue({
      content: [],
      totalElements: 0,
      totalPages: 0,
      number: 0,
      size: 5,
      first: true,
      last: true,
    }),
  },
}));

const mockCustomers: Customer[] = [
  {
    id: 1,
    name: 'Reliance Superstores',
    phone: '+91 98765 43210',
    email: 'contact@reliancesuper.com',
    address: '100 Marine Drive',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400001',
    gstNumber: '27AAAAA0000A1Z5',
    creditLimit: 50000,
    openingBalance: 1500,
    totalSales: 125000,
    totalPaid: 100000,
    totalReturns: 5000,
    currentBalance: 21500,
    active: true,
    saleCount: 14,
    createdAt: '2026-01-10T10:00:00',
    updatedAt: '2026-02-15T12:00:00',
  },
  {
    id: 2,
    name: 'Metro Cash & Carry',
    phone: '+91 91234 56789',
    creditLimit: 0,
    openingBalance: 0,
    totalSales: 0,
    totalPaid: 0,
    totalReturns: 0,
    currentBalance: 0,
    active: false,
    saleCount: 0,
    createdAt: '2026-02-01T10:00:00',
    updatedAt: '2026-02-01T10:00:00',
  },
];

describe('CustomerModal Component', () => {
  it('renders creation form when customer is null', () => {
    render(
      <CustomerModal
        isOpen={true}
        customer={null}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );

    expect(screen.getByText('Add New Customer')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/e\.g\. Apex Retailers Pvt Ltd/i)).toHaveValue('');
    expect(screen.getByPlaceholderText(/e\.g\. \+91 98765 43210/i)).toHaveValue('');
  });

  it('renders edit form with prefilled customer details', () => {
    render(
      <CustomerModal
        isOpen={true}
        customer={mockCustomers[0]}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );

    expect(screen.getByText('Edit Customer')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Reliance Superstores')).toBeInTheDocument();
    expect(screen.getByDisplayValue('+91 98765 43210')).toBeInTheDocument();
    expect(screen.getByDisplayValue('contact@reliancesuper.com')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Mumbai')).toBeInTheDocument();
  });
});

describe('CustomerDetailModal Component', () => {
  it('renders profile, financial summary, and contact information', () => {
    const handleEdit = vi.fn();

    render(
      <MemoryRouter>
        <CustomerDetailModal
          isOpen={true}
          customer={mockCustomers[0]}
          onClose={vi.fn()}
          onEdit={handleEdit}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('Reliance Superstores')).toBeInTheDocument();
    expect(screen.getByText('Customer ID: #1')).toBeInTheDocument();
    expect(screen.getByText('+91 98765 43210')).toBeInTheDocument();
    expect(screen.getByText('contact@reliancesuper.com')).toBeInTheDocument();
    expect(screen.getByText(/100 Marine Drive/i)).toBeInTheDocument();
    expect(screen.getByText(/GSTIN: 27AAAAA0000A1Z5/i)).toBeInTheDocument();
  });
});
