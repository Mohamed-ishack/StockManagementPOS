import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import BrandModal from '../../pages/brands/BrandModal';
import BrandDetailModal from '../../pages/brands/BrandDetailModal';
import type { Brand } from '../../types';

// Mock ToastContext
vi.mock('../../context/ToastContext', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  }),
}));

const mockBrands: Brand[] = [
  {
    id: 1,
    name: 'Samsung',
    description: 'Consumer electronics and semiconductors',
    active: true,
    productCount: 42,
    createdAt: '2026-01-01T10:00:00',
    updatedAt: '2026-01-02T10:00:00',
  },
  {
    id: 2,
    name: 'Apple',
    description: 'Hardware and smart devices',
    active: false,
    productCount: 0,
    createdAt: '2026-01-03T10:00:00',
    updatedAt: '2026-01-03T10:00:00',
  },
];

describe('BrandModal Component', () => {
  it('renders creation form when brand is null', () => {
    render(
      <BrandModal
        isOpen={true}
        brand={null}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );

    expect(screen.getByText('Create New Brand')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/e\.g\. Samsung, Apple, Nestle/i)).toHaveValue('');
  });

  it('renders edit form with prefilled values', () => {
    render(
      <BrandModal
        isOpen={true}
        brand={mockBrands[0]}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );

    expect(screen.getByText('Edit Brand')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Samsung')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Consumer electronics and semiconductors')).toBeInTheDocument();
  });
});

describe('BrandDetailModal Component', () => {
  it('renders brand details and product count', () => {
    const handleEdit = vi.fn();

    render(
      <BrandDetailModal
        isOpen={true}
        brand={mockBrands[0]}
        onClose={vi.fn()}
        onEdit={handleEdit}
      />
    );

    expect(screen.getByText('Samsung')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByText('Consumer electronics and semiconductors')).toBeInTheDocument();
  });
});
