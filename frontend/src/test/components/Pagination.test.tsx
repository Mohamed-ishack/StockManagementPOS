import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import Pagination from '../../components/common/Pagination';

describe('Pagination Component', () => {
  it('returns null when totalElements is 0', () => {
    const { container } = render(
      <Pagination
        currentPage={0}
        totalPages={0}
        totalElements={0}
        pageSize={10}
        onPageChange={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders correct entry ranges and page numbers', () => {
    render(
      <Pagination
        currentPage={0}
        totalPages={5}
        totalElements={48}
        pageSize={10}
        onPageChange={vi.fn()}
      />
    );

    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText('48')).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 5')).toBeInTheDocument();
  });

  it('disables previous and first buttons on the first page', () => {
    render(
      <Pagination
        currentPage={0}
        totalPages={5}
        totalElements={48}
        pageSize={10}
        onPageChange={vi.fn()}
      />
    );

    const firstBtn = screen.getByLabelText('First page');
    const prevBtn = screen.getByLabelText('Previous page');
    const nextBtn = screen.getByLabelText('Next page');
    const lastBtn = screen.getByLabelText('Last page');

    expect(firstBtn).toBeDisabled();
    expect(prevBtn).toBeDisabled();
    expect(nextBtn).not.toBeDisabled();
    expect(lastBtn).not.toBeDisabled();
  });

  it('calls onPageChange with incremented page on next click', () => {
    const handlePageChange = vi.fn();
    render(
      <Pagination
        currentPage={1}
        totalPages={5}
        totalElements={48}
        pageSize={10}
        onPageChange={handlePageChange}
      />
    );

    const nextBtn = screen.getByLabelText('Next page');
    fireEvent.click(nextBtn);
    expect(handlePageChange).toHaveBeenCalledWith(2);

    const prevBtn = screen.getByLabelText('Previous page');
    fireEvent.click(prevBtn);
    expect(handlePageChange).toHaveBeenCalledWith(0);
  });

  it('allows changing page size when onPageSizeChange is provided', () => {
    const handlePageSizeChange = vi.fn();
    render(
      <Pagination
        currentPage={0}
        totalPages={3}
        totalElements={25}
        pageSize={10}
        onPageChange={vi.fn()}
        onPageSizeChange={handlePageSizeChange}
        pageSizeOptions={[10, 20, 50]}
      />
    );

    const select = screen.getByLabelText('Rows per page');
    fireEvent.change(select, { target: { value: '20' } });
    expect(handlePageSizeChange).toHaveBeenCalledWith(20);
  });
});
