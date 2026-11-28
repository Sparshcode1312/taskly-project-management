import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { apiClient } from '@/services/api';

function ThrowingComponent(): React.ReactElement {
  throw new Error('Sensitive internal stack details');
}

describe('Chunk 5: ErrorBoundary and API Client Security', () => {
  it('catches rendering errors and shows a safe fallback UI without leaking internal details', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <ErrorBoundary>
        <ThrowingComponent />
      </ErrorBoundary>
    );

    expect(screen.getByText(/something went wrong/i)).toBeInTheDocument();
    expect(screen.queryByText(/sensitive internal stack details/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();

    consoleSpy.mockRestore();
  });

  it('configures apiClient with credentials and X-Requested-With CSRF header', () => {
    expect(apiClient.defaults.withCredentials).toBe(true);
    expect(apiClient.defaults.headers['X-Requested-With']).toBe('XMLHttpRequest');
  });
});

