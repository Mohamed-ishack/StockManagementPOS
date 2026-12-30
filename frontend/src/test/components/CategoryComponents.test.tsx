import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import CategoryModal from '../../pages/categories/CategoryModal';
import CategoryDetailModal from '../../pages/categories/CategoryDetailModal';
import CategoryHierarchyView from '../../pages/categories/CategoryHierarchyView';
import type { Category } from '../../types';

// Mock ToastContext
vi.mock('../../context/ToastContext', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  }),
}));

const mockCategories: Category[] = [
  {
    id: 1,
    name: 'Electronics',
    description: 'Gadgets and hardware',
    parentId: null,
    parentName: null,
    active: true,
    productCount: 15,
    createdAt: '2026-01-01T10:00:00',
    updatedAt: '2026-01-02T10:00:00',
  },
  {
    id: 2,
    name: 'Smartphones',
    description: 'Mobile phones and tablets',
    parentId: 1,
    parentName: 'Electronics',
    active: true,
    productCount: 8,
    createdAt: '2026-01-03T10:00:00',
    updatedAt: '2026-01-03T10:00:00',
  },
  {
    id: 3,
    name: 'Apparel',
    description: 'Clothing and fashion',
    parentId: null,
    parentName: null,
    active: false,
    productCount: 0,
    createdAt: '2026-01-04T10:00:00',
    updatedAt: '2026-01-04T10:00:00',
  },
];

describe('CategoryModal Component', () => {
  it('renders creation form when category is null', () => {
    render(
      <CategoryModal
        isOpen={true}
        category={null}
        categoriesList={mockCategories}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );

    expect(screen.getByText('Create New Category')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/e\.g\. Beverages, Electronics/i)).toHaveValue('');
  });

  it('renders edit form with prefilled values', () => {
    render(
      <CategoryModal
        isOpen={true}
        category={mockCategories[0]}
        categoriesList={mockCategories}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );

    expect(screen.getByText('Edit Category')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Electronics')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Gadgets and hardware')).toBeInTheDocument();
  });
});

describe('CategoryDetailModal Component', () => {
  it('renders category information, parent, and subcategories list', () => {
    const handleEdit = vi.fn();
    const handleAddSub = vi.fn();

    render(
      <CategoryDetailModal
        isOpen={true}
        category={mockCategories[0]}
        subcategories={[mockCategories[1]]}
        onClose={vi.fn()}
        onEdit={handleEdit}
        onAddSubcategory={handleAddSub}
      />
    );

    expect(screen.getByText('Electronics')).toBeInTheDocument();
    expect(screen.getByText('Primary Root Category')).toBeInTheDocument();
    expect(screen.getByText('Smartphones')).toBeInTheDocument();
    expect(screen.getByText('Gadgets and hardware')).toBeInTheDocument();
  });
});

describe('CategoryHierarchyView Component', () => {
  it('renders root nodes and subcategory children in tree structure', () => {
    render(
      <CategoryHierarchyView
        categories={mockCategories}
        onViewDetails={vi.fn()}
        onEdit={vi.fn()}
        onAddSubcategory={vi.fn()}
        onToggleStatus={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByText('Electronics')).toBeInTheDocument();
    expect(screen.getByText('Smartphones')).toBeInTheDocument();
    expect(screen.getByText('Apparel')).toBeInTheDocument();
    expect(screen.getByText(/top-level category hierarchies/i)).toBeInTheDocument();
  });
});
