import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ReportFilterBar } from '../../components/reports/ReportFilterBar';
import { ReportSummaryCards } from '../../components/reports/ReportSummaryCards';
import type { ReportFilter, ReportSummaryMetrics } from '../../types';

describe('ReportComponents Unit Tests', () => {
  it('renders ReportSummaryCards with real metrics and currency formatting', () => {
    const mockMetrics: ReportSummaryMetrics = {
      totalSales: 125000,
      totalPurchases: 80000,
      currentStockValue: 250000,
      totalExpenses: 15000,
      netProfit: 30000,
      cashSales: 75000,
      upiSales: 35000,
      cardSales: 15000,
      otherSales: 0,
      totalInvoices: 42,
      lowStockCount: 3,
      outOfStockCount: 1,
    };

    render(<ReportSummaryCards metrics={mockMetrics} />);

    expect(screen.getByText('Total Sales')).toBeDefined();
    expect(screen.getByText('₹1,25,000.00')).toBeDefined();
    expect(screen.getByText('Total Purchases')).toBeDefined();
    expect(screen.getByText('₹80,000.00')).toBeDefined();
    expect(screen.getByText('Stock Valuation')).toBeDefined();
    expect(screen.getByText('₹2,50,000.00')).toBeDefined();
    expect(screen.getByText('Estimated Profit')).toBeDefined();
    expect(screen.getByText('₹30,000.00')).toBeDefined();
    expect(screen.getByText('42 Invoices')).toBeDefined();
    expect(screen.getByText(/3 Low/i)).toBeDefined();
  });

  it('renders ReportFilterBar with date inputs and applies quick shortcuts', () => {
    const mockFilter: ReportFilter = {
      startDate: '2026-10-01',
      endDate: '2026-10-14',
    };
    const onFilterChange = vi.fn();
    const onSearch = vi.fn();
    const onReset = vi.fn();

    render(
      <ReportFilterBar
        category="SALES"
        filter={mockFilter}
        onFilterChange={onFilterChange}
        onSearch={onSearch}
        onReset={onReset}
      />
    );

    expect(screen.getByText('From Date')).toBeDefined();
    expect(screen.getByText('To Date')).toBeDefined();

    // Trigger Search
    const searchBtn = screen.getByRole('button', { name: /search/i });
    fireEvent.click(searchBtn);
    expect(onSearch).toHaveBeenCalled();

    // Trigger Quick shortcut 'Today'
    const todayBtn = screen.getByRole('button', { name: /today/i });
    fireEvent.click(todayBtn);
    expect(onFilterChange).toHaveBeenCalled();

    // Trigger Reset
    const resetBtn = screen.getByRole('button', { name: /reset/i });
    fireEvent.click(resetBtn);
    expect(onReset).toHaveBeenCalled();
  });

  it('renders ReportFilterBar for STOCK category with Brand, Category, Movement Type, and Search', () => {
    const mockFilter: ReportFilter = {};
    const onFilterChange = vi.fn();
    const onSearch = vi.fn();
    const onReset = vi.fn();

    render(
      <ReportFilterBar
        category="STOCK"
        filter={mockFilter}
        onFilterChange={onFilterChange}
        onSearch={onSearch}
        onReset={onReset}
        categories={[{ id: 1, name: 'Beverages' }]}
        brands={[{ id: 2, name: 'Nestle' }]}
      />
    );

    // Verify Stock-specific filters are present
    expect(screen.getByText('Brand')).toBeDefined();
    expect(screen.getByText('Category')).toBeDefined();
    expect(screen.getByText('Movement Type')).toBeDefined();
    expect(screen.getByText('Keyword / SKU / Barcode')).toBeDefined();
    expect(screen.getByText('Include Inactive Records')).toBeDefined();

    // Verify Date range is not present for STOCK
    expect(screen.queryByText('From Date')).toBeNull();
  });
});
