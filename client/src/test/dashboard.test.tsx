import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthContextValue } from '@/contexts/AuthContext';
import { DashboardPage } from '@/pages/DashboardPage';
import { dashboardService } from '@/services/dashboard.service';
import { workspaceService } from '@/services/workspace.service';

vi.mock('@/services/dashboard.service', () => ({
  dashboardService: {
    getOverview: vi.fn(),
  },
}));

vi.mock('@/services/workspace.service', () => ({
  workspaceService: {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

function renderDashboard() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const authValue: AuthContextValue = {
    user: {
      id: 'user_1',
      name: 'Alex Rivera',
      email: 'alex@example.com',
      avatarUrl: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    isLoading: false,
    isAuthenticated: true,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    isLoggingIn: false,
    isRegistering: false,
    isLoggingOut: false,
  };

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={authValue}>
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows loading state while fetching dashboard overview', () => {
    vi.mocked(dashboardService.getOverview).mockReturnValue(new Promise(() => {}));
    renderDashboard();
    expect(screen.getByLabelText(/loading dashboard/i)).toBeInTheDocument();
  });

  it('renders empty state for new user and handles workspace creation validation & submission', async () => {
    const user = userEvent.setup();

    vi.mocked(dashboardService.getOverview).mockResolvedValue({
      stats: { totalWorkspaces: 0, totalBoards: 0, starredBoardsCount: 0 },
      workspaces: [],
      recentBoards: [],
      starredBoards: [],
      myBoards: [],
      pagination: { page: 1, limit: 24, total: 0, totalPages: 1 },
      recentActivity: [],
    });

    vi.mocked(workspaceService.create).mockResolvedValue({
      id: 'ws_1',
      name: 'Engineering',
      slug: 'engineering',
      description: 'Core team',
      currentUserRole: 'OWNER',
      memberCount: 1,
      boardCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    renderDashboard();

    expect(await screen.findByText(/your workspace starts here/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /new workspace/i }));

    const dialog = await screen.findByRole('dialog');

    // Validation on empty submit
    await user.click(within(dialog).getByRole('button', { name: /^create workspace$/i }));
    expect(await within(dialog).findByText(/workspace name is required/i)).toBeInTheDocument();

    // Valid submit
    await user.type(within(dialog).getByLabelText(/workspace name/i), 'Engineering');
    await user.click(within(dialog).getByRole('button', { name: /^create workspace$/i }));

    await waitFor(() => {
      expect(workspaceService.create).toHaveBeenCalledWith({
        name: 'Engineering',
        description: null,
      });
    });
  });

  it('displays error message when dashboard fetch fails', async () => {
    vi.mocked(dashboardService.getOverview).mockRejectedValue(
      new Error('Database connection failed')
    );

    renderDashboard();

    expect(await screen.findByText(/failed to load dashboard/i)).toBeInTheDocument();
    expect(screen.getByText(/database connection failed/i)).toBeInTheDocument();
  });
});

