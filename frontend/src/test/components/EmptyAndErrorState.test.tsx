import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';

describe('EmptyState Component', () => {
  it('renders title and description', () => {
    render(
      <EmptyState
        title="No Products Found"
        description="Try adjusting your search criteria"
      />
    );
    expect(screen.getByText('No Products Found')).toBeInTheDocument();
    expect(screen.getByText('Try adjusting your search criteria')).toBeInTheDocument();
  });

  it('handles action button click', () => {
    const handleAction = vi.fn();
    render(
      <EmptyState
        title="No Records"
        actionLabel="Create Record"
        onAction={handleAction}
      />
    );

    const btn = screen.getByText('Create Record');
    fireEvent.click(btn);
    expect(handleAction).toHaveBeenCalledTimes(1);
  });
});

describe('ErrorState Component', () => {
  it('renders default title and error message', () => {
    render(<ErrorState message="Failed to load stock data" />);
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.getByText('Failed to load stock data')).toBeInTheDocument();
  });

  it('renders retry button and triggers callback on click', () => {
    const handleRetry = vi.fn();
    render(<ErrorState message="Network timeout" onRetry={handleRetry} />);

    const retryBtn = screen.getByRole('button', { name: /try again/i });
    fireEvent.click(retryBtn);
    expect(handleRetry).toHaveBeenCalledTimes(1);
  });
});
