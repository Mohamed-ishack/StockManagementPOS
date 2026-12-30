import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import Badge from '../../components/common/Badge';

describe('Badge Component', () => {
  it('renders children correctly', () => {
    render(<Badge>Active</Badge>);
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('applies success variant styles', () => {
    render(<Badge variant="success">Paid</Badge>);
    const element = screen.getByText('Paid');
    expect(element.className).toContain('bg-emerald-50');
    expect(element.className).toContain('text-emerald-700');
  });

  it('applies danger variant styles', () => {
    render(<Badge variant="danger">Out of Stock</Badge>);
    const element = screen.getByText('Out of Stock');
    expect(element.className).toContain('bg-rose-50');
    expect(element.className).toContain('text-rose-700');
  });

  it('applies warning variant styles', () => {
    render(<Badge variant="warning">Low Stock</Badge>);
    const element = screen.getByText('Low Stock');
    expect(element.className).toContain('bg-amber-50');
    expect(element.className).toContain('text-amber-700');
  });

  it('applies sm and md size classes correctly', () => {
    const { rerender } = render(<Badge size="sm">Small</Badge>);
    expect(screen.getByText('Small').className).toContain('text-[11px]');

    rerender(<Badge size="md">Medium</Badge>);
    expect(screen.getByText('Medium').className).toContain('text-xs');
  });
});
