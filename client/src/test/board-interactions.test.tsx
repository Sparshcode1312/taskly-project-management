import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthContextValue } from '@/contexts/AuthContext';
import { BoardPage } from '@/pages/BoardPage';
import { boardService } from '@/services/board.service';
import { commentService } from '@/services/comment.service';
import { labelService } from '@/services/label.service';
import { listService } from '@/services/list.service';

vi.mock('@/services/board.service', () => ({
  boardService: {
    getById: vi.fn(),
    getActivity: vi.fn(),
    toggleStar: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock('@/services/list.service', () => ({
  listService: {
    create: vi.fn(),
    update: vi.fn(),
    reorder: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock('@/services/label.service', () => ({
  labelService: {
    listByBoard: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    assignToCard: vi.fn(),
    removeFromCard: vi.fn(),
  },
}));

vi.mock('@/services/comment.service', () => ({
  commentService: {
    listByCard: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

function buildMockBoard(now: string) {
  return {
    id: 'board_1',
    workspaceId: 'ws_1',
    workspace: { id: 'ws_1', name: 'Engineering', slug: 'engineering' },
    title: 'Sprint 12',
    description: 'API & UI delivery',
    background: 'sky' as const,
    visibility: 'WORKSPACE' as const,
    position: 0,
    createdBy: {
      id: 'user_1',
      name: 'Alex Rivera',
      email: 'alex@example.com',
      avatarUrl: null,
    },
    isStarred: false,
    permissions: { canEdit: true, canAdmin: true },
    labels: [{ id: 'label_1', boardId: 'board_1', name: 'Backend', color: 'blue' as const }],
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
            title: 'Build schema',
            description: null,
            status: 'TODO' as const,
            priority: 'HIGH' as const,
            position: 0,
            dueDate: null,
            isArchived: false,
            creator: {
              id: 'user_1',
              name: 'Alex Rivera',
              email: 'alex@example.com',
              avatarUrl: null,
            },
            assignee: null,
            labels: [
              { id: 'label_1', boardId: 'board_1', name: 'Backend', color: 'blue' as const },
            ],
            commentCount: 0,
            createdAt: now,
            updatedAt: now,
          },
        ],
      },
    ],
  };
}

function renderBoardPage() {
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
        <MemoryRouter initialEntries={['/boards/board_1']}>
          <Routes>
            <Route path="/boards/:boardId" element={<BoardPage />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}

describe('BoardPage interactions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders lists, cards, labels, validates empty list title, and creates a list', async () => {
    const user = userEvent.setup();
    const now = new Date().toISOString();
    vi.mocked(boardService.getById).mockResolvedValue(buildMockBoard(now));
    vi.mocked(listService.create).mockResolvedValue({
      id: 'list_2',
      boardId: 'board_1',
      title: 'In Progress',
      position: 1,
      createdAt: now,
      updatedAt: now,
      cards: [],
    });

    renderBoardPage();

    expect(await screen.findByRole('heading', { name: 'Sprint 12' })).toBeInTheDocument();
    expect(screen.getByText('To Do')).toBeInTheDocument();
    expect(screen.getByText('Build schema')).toBeInTheDocument();
    expect(screen.getAllByText('Backend').length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('button', { name: /add another list/i }));
    await user.click(screen.getByRole('button', { name: /^add list$/i }));
    expect(await screen.findByText(/list title is required/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/new list title/i), 'In Progress');
    await user.click(screen.getByRole('button', { name: /^add list$/i }));

    await waitFor(() => {
      expect(listService.create).toHaveBeenCalledWith('board_1', {
        title: 'In Progress',
      });
    });
  }, 15000);

  it('opens the labels dialog and creates a new board label', async () => {
    const user = userEvent.setup();
    const now = new Date().toISOString();
    vi.mocked(boardService.getById).mockResolvedValue(buildMockBoard(now));
    vi.mocked(labelService.create).mockResolvedValue({
      id: 'label_2',
      boardId: 'board_1',
      name: 'Urgent',
      color: 'red',
    });

    expect(commentService).toBeDefined();

    renderBoardPage();

    expect(await screen.findByRole('heading', { name: 'Sprint 12' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^labels$/i }));
    await user.type(screen.getByLabelText(/new label/i), 'Urgent');
    await user.click(screen.getByRole('button', { name: /color red/i }));
    await user.click(screen.getByRole('button', { name: /^create$/i }));

    await waitFor(() => {
      expect(labelService.create).toHaveBeenCalledWith('board_1', {
        name: 'Urgent',
        color: 'red',
      });
    });
  }, 15000);
});
