import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthContextValue } from '@/contexts/AuthContext';
import { LandingPage } from '@/pages/LandingPage';

function renderLanding(isAuthenticated = false) {
  const authValue: AuthContextValue = {
    user: isAuthenticated
      ? {
          id: 'user_1',
          name: 'Alex Rivera',
          email: 'alex@example.com',
          avatarUrl: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
      : null,
    isLoading: false,
    isAuthenticated,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    isLoggingIn: false,
    isRegistering: false,
    isLoggingOut: false,
  };

  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('LandingPage', () => {
  it('renders Taskly liquid glass navbar, hero content, and video asset with fallback', () => {
    const { container } = renderLanding(false);

    expect(
      screen.getByRole('heading', { name: /work smarter, achieve faster/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/rated 4\.9\/5 by 2700\+ customers/i)).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: /primary site navigation/i });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /signup/i })).toHaveAttribute('href', '/register');
    expect(screen.getByRole('link', { name: /get started now/i })).toHaveAttribute(
      'href',
      '/register'
    );

    const video = container.querySelector('video');
    expect(video).not.toBeNull();
    expect(container.querySelector('video source')).toHaveAttribute(
      'src',
      'https://future.co/images/homepage/glassy-orb/orb-purple.webm'
    );

    // Fallback orb replaces <video> cleanly when video fails to load
    fireEvent.error(video!);
    expect(container.querySelector('video')).toBeNull();
  });

  it('directs authenticated users to dashboard from hero and navbar CTAs', () => {
    renderLanding(true);

    expect(screen.getByRole('link', { name: /^dashboard$/i })).toHaveAttribute(
      'href',
      '/dashboard'
    );
    const dashboardCtas = screen.getAllByRole('link', { name: /open your dashboard/i });
    expect(dashboardCtas.length).toBeGreaterThanOrEqual(1);
    for (const cta of dashboardCtas) {
      expect(cta).toHaveAttribute('href', '/dashboard');
    }
  });
});

