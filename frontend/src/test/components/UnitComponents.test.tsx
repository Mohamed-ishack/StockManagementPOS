import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import UnitModal from '../../pages/units/UnitModal';
import UnitDetailModal from '../../pages/units/UnitDetailModal';
import type { Unit } from '../../types';

// Mock ToastContext
vi.mock('../../context/ToastContext', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  }),
}));

const mockUnits: Unit[] = [
  {
    id: 1,
    name: 'Kilogram',
    shortName: 'kg',
    allowDecimal: true,
    active: true,
    productCount: 18,
    createdAt: '2026-01-01T10:00:00',
    updatedAt: '2026-01-02T10:00:00',
  },
  {
    id: 2,
    name: 'Piece',
    shortName: 'pc',
    allowDecimal: false,
    active: true,
    productCount: 50,
    createdAt: '2026-01-03T10:00:00',
    updatedAt: '2026-01-03T10:00:00',
  },
];

describe('UnitModal Component', () => {
  it('renders creation form when unit is null and applies presets on click', () => {
    render(
      <UnitModal
        isOpen={true}
        unit={null}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );

    expect(screen.getByText('Create Unit of Measure')).toBeInTheDocument();
    
    // Click on preset button
    const presetBtn = screen.getByText('Piece (pc)');
    fireEvent.click(presetBtn);

    expect(screen.getByPlaceholderText(/e\.g\. Kilogram, Piece, Liter/i)).toHaveValue('Piece');
    expect(screen.getByPlaceholderText(/e\.g\. kg, pc, L, m, box/i)).toHaveValue('pc');
  });

  it('renders edit form with prefilled values', () => {
    render(
      <UnitModal
        isOpen={true}
        unit={mockUnits[0]}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );

    expect(screen.getByText('Edit Unit of Measure')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Kilogram')).toBeInTheDocument();
    expect(screen.getByDisplayValue('kg')).toBeInTheDocument();
  });
});

describe('UnitDetailModal Component', () => {
  it('renders unit details, decimal rule, and product count', () => {
    const handleEdit = vi.fn();

    render(
      <UnitDetailModal
        isOpen={true}
        unit={mockUnits[0]}
        onClose={vi.fn()}
        onEdit={handleEdit}
      />
    );

    expect(screen.getByText('Kilogram')).toBeInTheDocument();
    expect(screen.getByText('kg')).toBeInTheDocument();
    expect(screen.getByText('Decimals Allowed')).toBeInTheDocument();
    expect(screen.getByText('18')).toBeInTheDocument();
  });
});
