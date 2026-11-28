import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthContextValue } from '@/contexts/AuthContext';
import { BoardPage } from '@/pages/BoardPage';
import { boardService } from '@/services/board.service';
import type { BoardAiSummaryRecord } from '@/types/board.types';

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

function buildMockBoard(role: 'OWNER' | 'MEMBER' | 'VIEWER' = 'OWNER') {
  const now = new Date().toISOString();
  return {
    id: 'board_1',
    workspaceId: 'ws_1',
    workspace: { id: 'ws_1', name: 'Engineering', slug: 'engineering' },
    title: 'Q4 Launch Board',
    description: 'Cross-functional launch tracker',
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
    permissions: {
      role,
      canEdit: role !== 'VIEWER',
      canAdmin: role === 'OWNER',
      canGenerateAiSummary: role !== 'VIEWER',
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
        title: 'In Progress',
        position: 0,
        createdAt: now,
        updatedAt: now,
        cards: [],
      },
    ],
  };
}

function buildMockSummary(overrides?: Partial<BoardAiSummaryRecord>): BoardAiSummaryRecord {
  const now = new Date().toISOString();
  return {
    boardId: 'board_1',
    provider: 'gemini',
    model: 'gemini-3.8-flash',
    generatedAt: now,
    generatedBy: { id: 'user_1', name: 'Alex Rivera' },
    boardDataVersion: 'v1',
    cached: false,
    isStale: false,
    metrics: {
      calculatedAt: now,
      timeZone: 'UTC',
      totalCards: 4,
      completedCards: 1,
      inProgressCards: 2,
      pendingCards: 1,
      archivedCardsCount: 0,
      completionPercentage: 25,
      statusBreakdown: { TODO: 1, IN_PROGRESS: 1, IN_REVIEW: 1, DONE: 1 },
      progressByList: [
        {
          listId: 'list_1',
          listTitle: 'In Progress',
          totalCards: 4,
          completedCards: 1,
          inProgressCards: 2,
          pendingCards: 1,
          completionPercentage: 25,
        },
      ],
      overdueTasks: [
        {
          cardId: 'card_1',
          title: 'Fix webhook retry',
          listTitle: 'In Progress',
          status: 'IN_PROGRESS',
          priority: 'URGENT',
          dueDate: new Date(Date.now() - 86400000).toISOString(),
          assigneeName: 'Alex Rivera',
        },
      ],
      upcomingTasks: [
        {
          cardId: 'card_2',
          title: 'Publish changelog',
          listTitle: 'In Progress',
          status: 'TODO',
          priority: 'MEDIUM',
          dueDate: new Date(Date.now() + 2 * 86400000).toISOString(),
          assigneeName: null,
        },
      ],
      teamWorkload: [
        {
          memberId: 'user_1',
          memberName: 'Alex Rivera',
          totalAssigned: 2,
          completed: 1,
          incomplete: 1,
          overdue: 1,
        },
      ],
      unassignedWorkload: { total: 2, completed: 0, incomplete: 2, overdue: 0 },
      potentialWorkloadImbalance: false,
      recentActivity: [
        {
          id: 'act_1',
          actorName: 'Alex Rivera',
          action: 'CARD_CREATED',
          description: 'Created card "Fix webhook retry"',
          cardTitle: 'Fix webhook retry',
          createdAt: now,
        },
      ],
    },
    narrative: {
      executiveSummary: {
        projectOverview: 'Launch readiness board for Q4 release.',
        overallProgress: 'One of four cards completed (25%).',
        recentDevelopments: 'Recent card creation and progress updates.',
        projectCondition: 'At risk due to one overdue urgent item.',
      },
      blockersAndRisks: {
        items: [
          {
            title: 'Overdue webhook task',
            severity: 'high',
            status: 'confirmed_fact',
            evidence: 'Due date passed without completion.',
            affectedTasks: ['Fix webhook retry'],
          },
        ],
        summaryNote: 'One confirmed overdue blocker identified.',
      },
      workloadObservations: {
        summary: 'Two cards assigned to Alex Rivera and two unassigned.',
        imbalanceDetected: false,
        details: null,
      },
      recentActivitySummary: {
        summary: 'Recent activity shows active card creation.',
        highlights: [{ description: 'Created Fix webhook retry', timestamp: now }],
      },
      recommendedNextActions: [
        {
          priorityRank: 1,
          action: 'Prioritize resolving Fix webhook retry',
          rationale: 'Card is marked Urgent and overdue.',
          targetTasks: ['Fix webhook retry'],
        },
        {
          priorityRank: 2,
          action: 'Assign Publish changelog before deadline',
          rationale: 'Task is due within 7 days and currently unassigned.',
          targetTasks: ['Publish changelog'],
        },
        {
          priorityRank: 3,
          action: 'Verify release checklist completion',
          rationale: 'Ensures smooth final launch handoff.',
          targetTasks: [],
        },
      ],
    },
    ...overrides,
  };
}

function renderBoard() {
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

describe('BoardPage AI Summary feature', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('opens AI Summary dialog, displays loading state, and renders all structured sections', async () => {
    const user = userEvent.setup();
    vi.mocked(boardService.getById).mockResolvedValue(buildMockBoard('OWNER'));
    vi.mocked(boardService.getAiSummary).mockResolvedValue(null);

    let resolveGeneration: (value: BoardAiSummaryRecord) => void;
    vi.mocked(boardService.generateAiSummary).mockReturnValue(
      new Promise((resolve) => {
        resolveGeneration = resolve;
      })
    );

    renderBoard();

    const aiBtn = await screen.findByRole('button', { name: /ai summary/i });
    await user.click(aiBtn);

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(
      await screen.findByText(/analyzing board lists, tasks, dates, and activity/i)
    ).toBeInTheDocument();

    resolveGeneration!(buildMockSummary());

    expect(await screen.findByText(/executive summary/i)).toBeInTheDocument();
    expect(screen.getByText(/launch readiness board for q4 release/i)).toBeInTheDocument();
    expect(screen.getByText(/25% complete/i)).toBeInTheDocument();
    expect(screen.getByText(/overdue webhook task/i)).toBeInTheDocument();
    expect(screen.getByText(/^Publish changelog$/i)).toBeInTheDocument();
    expect(screen.getByText(/prioritize resolving fix webhook retry/i)).toBeInTheDocument();
    expect(screen.getByText(/last generated/i)).toBeInTheDocument();
  });

  it('shows error state with Retry and supports Refresh Summary with latest data', async () => {
    const user = userEvent.setup();
    vi.mocked(boardService.getById).mockResolvedValue(buildMockBoard('OWNER'));
    vi.mocked(boardService.getAiSummary).mockResolvedValue(null);
    vi.mocked(boardService.generateAiSummary)
      .mockRejectedValueOnce(new Error('AI provider unavailable'))
      .mockResolvedValueOnce(buildMockSummary())
      .mockResolvedValueOnce(
        buildMockSummary({
          narrative: {
            ...buildMockSummary().narrative,
            executiveSummary: {
              ...buildMockSummary().narrative.executiveSummary,
              projectOverview: 'Refreshed board overview with updated tasks.',
            },
          },
        })
      );

    renderBoard();

    await user.click(await screen.findByRole('button', { name: /ai summary/i }));

    expect(await screen.findByText(/could not load ai summary/i)).toBeInTheDocument();
    expect(screen.getByText(/ai provider unavailable/i)).toBeInTheDocument();

    // Retry recovers and displays summary
    await user.click(screen.getByRole('button', { name: /^retry$/i }));
    expect(
      await screen.findByText(/launch readiness board for q4 release/i)
    ).toBeInTheDocument();

    // Refresh Summary triggers refresh: true
    await user.click(screen.getByRole('button', { name: /refresh summary/i }));
    await waitFor(() => {
      expect(boardService.generateAiSummary).toHaveBeenLastCalledWith(
        'board_1',
        expect.objectContaining({ refresh: true })
      );
    });
    expect(
      await screen.findByText(/refreshed board overview with updated tasks/i)
    ).toBeInTheDocument();
  });

  it('prevents VIEWER from generating or refreshing AI summary while allowing read-only view', async () => {
    const user = userEvent.setup();
    vi.mocked(boardService.getById).mockResolvedValue(buildMockBoard('VIEWER'));
    vi.mocked(boardService.getAiSummary).mockResolvedValue(buildMockSummary());

    renderBoard();

    await user.click(await screen.findByRole('button', { name: /ai summary/i }));

    expect(
      await screen.findByText(/launch readiness board for q4 release/i)
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /refresh summary/i })).not.toBeInTheDocument();
    expect(boardService.generateAiSummary).not.toHaveBeenCalled();
  });
});

