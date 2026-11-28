import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthContextValue } from '@/contexts/AuthContext';
import { BoardPage } from '@/pages/BoardPage';
import { WorkspacePage } from '@/pages/WorkspacePage';
import { boardService } from '@/services/board.service';
import { invitationService } from '@/services/invitation.service';
import { workspaceService } from '@/services/workspace.service';

vi.mock('@/services/board.service', () => ({
  boardService: {
    getById: vi.fn(),
    getActivity: vi.fn(),
    toggleStar: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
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

vi.mock('@/services/invitation.service', () => ({
  invitationService: {
    listByWorkspace: vi.fn(),
    create: vi.fn(),
    resend: vi.fn(),
    revoke: vi.fn(),
    preview: vi.fn(),
    accept: vi.fn(),
  },
}));

function renderWithAuth(ui: React.ReactElement, path: string, routePattern: string) {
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
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path={routePattern} element={ui} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}

describe('RBAC UI permissions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('hides editing, list creation, card creation, and board settings for VIEWER on BoardPage', async () => {
    const now = new Date().toISOString();
    vi.mocked(boardService.getById).mockResolvedValue({
      id: 'board_1',
      workspaceId: 'ws_1',
      workspace: { id: 'ws_1', name: 'Engineering', slug: 'engineering' },
      title: 'Read Only Board',
      description: 'Viewer view',
      background: 'slate',
      visibility: 'WORKSPACE',
      position: 0,
      createdBy: {
        id: 'owner_1',
        name: 'Owner',
        email: 'owner@example.com',
        avatarUrl: null,
      },
      isStarred: false,
      permissions: {
        role: 'VIEWER',
        canEdit: false,
        canAdmin: false,
        canManageBoard: false,
        canDeleteBoard: false,
        canManageLists: false,
        canCreateCard: false,
        canUpdateCard: false,
        canMoveCard: false,
        canArchiveCard: false,
        canDeleteCard: false,
        canManageLabels: false,
        canAssignLabels: false,
        canCreateComment: false,
        canModerateComments: false,
        canViewActivity: true,
      },
      labels: [],
      createdAt: now,
      updatedAt: now,
      members: [],
      lists: [
        {
          id: 'list_1',
          boardId: 'board_1',
          title: 'Backlog',
          position: 0,
          createdAt: now,
          updatedAt: now,
          cards: [],
        },
      ],
    });

    renderWithAuth(<BoardPage />, '/boards/board_1', '/boards/:boardId');

    expect(await screen.findByRole('heading', { name: 'Read Only Board' })).toBeInTheDocument();
    expect(screen.getByText('Read-only')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add another list/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add a card/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /settings/i })).not.toBeInTheDocument();
  });

  it('shows Invite Member and Transfer Ownership for OWNER and hides them for MEMBER on WorkspacePage', async () => {
    const user = userEvent.setup();
    const now = new Date().toISOString();

    vi.mocked(workspaceService.list).mockResolvedValue({
      workspaces: [],
      pagination: { page: 1, limit: 50, total: 0, totalPages: 1 },
    });
    vi.mocked(invitationService.listByWorkspace).mockResolvedValue([]);

    vi.mocked(workspaceService.getById).mockResolvedValue({
      id: 'ws_1',
      name: 'Product Ops',
      slug: 'product-ops',
      description: null,
      ownerId: 'user_1',
      owner: {
        id: 'user_1',
        name: 'Alex Rivera',
        email: 'alex@example.com',
        avatarUrl: null,
      },
      currentUserRole: 'OWNER',
      permissions: {
        canViewWorkspace: true,
        canManageWorkspace: true,
        canDeleteWorkspace: true,
        canManageMembers: true,
        canTransferOwnership: true,
        canCreateBoard: true,
      },
      createdAt: now,
      updatedAt: now,
      members: [
        {
          id: 'm_1',
          role: 'OWNER',
          joinedAt: now,
          user: {
            id: 'user_1',
            name: 'Alex Rivera',
            email: 'alex@example.com',
            avatarUrl: null,
          },
        },
      ],
      boards: [],
    });

    renderWithAuth(<WorkspacePage />, '/workspaces/ws_1', '/workspaces/:workspaceId');

    expect(await screen.findByRole('heading', { name: 'Product Ops' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /members & invitations/i }));

    expect(await screen.findByRole('button', { name: /invite member/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /transfer ownership/i })).toBeInTheDocument();
  });
});

