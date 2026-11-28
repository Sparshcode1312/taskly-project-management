import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthContextValue } from '@/contexts/AuthContext';
import { UserMenu } from '@/components/layout/UserMenu';
import { BoardPage } from '@/pages/BoardPage';
import { authService } from '@/services/auth.service';
import { boardService } from '@/services/board.service';
import { cardService } from '@/services/card.service';

vi.mock('@/services/auth.service', () => ({
  authService: {
    register: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    getCurrentUser: vi.fn(),
    updateProfile: vi.fn(),
    changePassword: vi.fn(),
  },
}));

vi.mock('@/services/board.service', () => ({
  boardService: {
    getById: vi.fn(),
    getActivity: vi.fn(),
    toggleStar: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    getAiSummary: vi.fn(),
    generateAiSummary: vi.fn(),
  },
}));

vi.mock('@/services/card.service', () => ({
  cardService: {
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    duplicate: vi.fn(),
    archive: vi.fn(),
    restore: vi.fn(),
    move: vi.fn(),
    reorder: vi.fn(),
    remove: vi.fn(),
  },
}));

describe('Chunk 7 Frontend Audit: Assignee Selection & Account Settings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function renderWithAuth(ui: React.ReactElement, initialPath = '/boards/board_1') {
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
          <MemoryRouter initialEntries={[initialPath]}>
            <Routes>
              <Route path="/boards/:boardId" element={ui} />
              <Route path="*" element={ui} />
            </Routes>
          </MemoryRouter>
        </AuthContext.Provider>
      </QueryClientProvider>
    );
  }

  it('allows assigning a workspace member to a card from CardDetailsModal', async () => {
    const user = userEvent.setup();
    const now = new Date().toISOString();

    vi.mocked(boardService.getById).mockResolvedValue({
      id: 'board_1',
      workspaceId: 'ws_1',
      workspace: { id: 'ws_1', name: 'Engineering', slug: 'engineering' },
      title: 'Audit Sprint',
      description: null,
      background: 'sky',
      visibility: 'WORKSPACE',
      position: 0,
      createdBy: { id: 'user_1', name: 'Alex Rivera', email: 'alex@example.com', avatarUrl: null },
      isStarred: false,
      permissions: { role: 'OWNER', canEdit: true, canAdmin: true },
      labels: [],
      assignableMembers: [
        { id: 'user_1', name: 'Alex Rivera', email: 'alex@example.com', avatarUrl: null },
        { id: 'user_2', name: 'Sam Teammate', email: 'sam@example.com', avatarUrl: null },
      ],
      createdAt: now,
      updatedAt: now,
      members: [],
      lists: [
        {
          id: 'list_1',
          boardId: 'board_1',
          title: 'To Do',
          position: 0,
          createdAt: now,
          updatedAt: now,
          cards: [
            {
              id: 'card_1',
              listId: 'list_1',
              title: 'Assign Integration Task',
              description: null,
              status: 'TODO',
              priority: 'MEDIUM',
              position: 0,
              dueDate: null,
              isArchived: false,
              creator: { id: 'user_1', name: 'Alex Rivera', email: 'alex@example.com', avatarUrl: null },
              assignee: null,
              labels: [],
              commentCount: 0,
              createdAt: now,
              updatedAt: now,
            },
          ],
        },
      ],
    });

    vi.mocked(cardService.getById).mockResolvedValue({
      id: 'card_1',
      listId: 'list_1',
      title: 'Assign Integration Task',
      description: null,
      status: 'TODO',
      priority: 'MEDIUM',
      position: 0,
      dueDate: null,
      isArchived: false,
      creator: { id: 'user_1', name: 'Alex Rivera', email: 'alex@example.com', avatarUrl: null },
      assignee: null,
      labels: [],
      commentCount: 0,
      list: { id: 'list_1', title: 'To Do' },
      board: {
        id: 'board_1',
        title: 'Audit Sprint',
        workspace: { id: 'ws_1', name: 'Engineering' },
      },
      comments: [],
      activityLogs: [],
      createdAt: now,
      updatedAt: now,
    });

    vi.mocked(cardService.update).mockResolvedValue({
      id: 'card_1',
      listId: 'list_1',
      title: 'Assign Integration Task',
      description: null,
      status: 'TODO',
      priority: 'MEDIUM',
      position: 0,
      dueDate: null,
      isArchived: false,
      creator: { id: 'user_1', name: 'Alex Rivera', email: 'alex@example.com', avatarUrl: null },
      assignee: { id: 'user_2', name: 'Sam Teammate', email: 'sam@example.com', avatarUrl: null },
      labels: [],
      commentCount: 0,
      createdAt: now,
      updatedAt: now,
    });

    renderWithAuth(<BoardPage />);

    await user.click(await screen.findByText('Assign Integration Task'));
    const assigneeSelect = await screen.findByLabelText(/assignee/i);
    await user.selectOptions(assigneeSelect, 'user_2');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(cardService.update).toHaveBeenCalledWith(
        'card_1',
        expect.objectContaining({ assigneeId: 'user_2' })
      );
    });
  });

  it('allows authenticated user to open Account settings and update display name and password', async () => {
    const user = userEvent.setup();
    vi.mocked(authService.updateProfile).mockResolvedValue({
      id: 'user_1',
      name: 'Alex Updated',
      email: 'alex@example.com',
      avatarUrl: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    vi.mocked(authService.changePassword).mockResolvedValue(undefined);

    renderWithAuth(<UserMenu />, '/dashboard');

    await user.click(screen.getByRole('button', { name: /account menu/i }));
    await user.click(await screen.findByText(/account settings/i));

    const nameInput = await screen.findByLabelText(/full name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Alex Updated');
    await user.click(screen.getByRole('button', { name: /save profile/i }));

    await waitFor(() => {
      expect(authService.updateProfile).toHaveBeenCalledWith({
        name: 'Alex Updated',
        avatarUrl: null,
      });
    });

    await user.type(screen.getByLabelText(/current password/i), 'Password123');
    await user.type(screen.getByLabelText(/new password/i), 'NewPassword123');
    await user.click(screen.getByRole('button', { name: /update password/i }));

    await waitFor(() => {
      expect(authService.changePassword).toHaveBeenCalledWith({
        currentPassword: 'Password123',
        newPassword: 'NewPassword123',
      });
    });
  });
});
