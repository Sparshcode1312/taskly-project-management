import { WorkspaceRole } from '@prisma/client';
import { dashboardRepository } from './dashboard.repository.js';

function mapBoardSummary(board: {
  id: string;
  workspaceId: string;
  workspace: { id: string; name: string; slug: string };
  title: string;
  description: string | null;
  background: string;
  visibility: string;
  position: number;
  createdBy: { id: string; name: string; email: string; avatarUrl: string | null };
  stars: Array<{ userId: string }>;
  _count: { lists: number };
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: board.id,
    workspaceId: board.workspaceId,
    workspace: board.workspace,
    title: board.title,
    description: board.description,
    background: board.background,
    visibility: board.visibility,
    position: board.position,
    createdBy: board.createdBy,
    isStarred: board.stars.length > 0,
    listCount: board._count.lists,
    createdAt: board.createdAt,
    updatedAt: board.updatedAt,
  };
}

export const dashboardService = {
  async getOverview(userId: string, params: { q?: string; page: number; limit: number }) {
    const data = await dashboardRepository.getDashboardData({
      userId,
      q: params.q,
      page: params.page,
      limit: params.limit,
    });

    return {
      stats: {
        totalWorkspaces: data.workspaces.length,
        totalBoards: data.totalAccessibleBoards,
        starredBoardsCount: data.starredBoards.length,
      },
      workspaces: data.workspaces.map((ws) => ({
        id: ws.id,
        name: ws.name,
        slug: ws.slug,
        description: ws.description,
        currentUserRole: ws.members[0]?.role ?? WorkspaceRole.MEMBER,
        memberCount: ws._count.members,
        boardCount: ws._count.boards,
        createdAt: ws.createdAt,
        updatedAt: ws.updatedAt,
      })),
      recentBoards: data.recentVisits.map((visit) => ({
        ...mapBoardSummary(visit.board),
        visitedAt: visit.visitedAt,
      })),
      starredBoards: data.starredBoards.map(mapBoardSummary),
      myBoards: data.filteredBoards.map(mapBoardSummary),
      pagination: {
        page: params.page,
        limit: params.limit,
        total: data.filteredBoardsTotal,
        totalPages: Math.max(1, Math.ceil(data.filteredBoardsTotal / params.limit)),
      },
      recentActivity: data.recentActivity.map((item) => ({
        id: item.id,
        action: item.action,
        entityType: item.entityType,
        entityId: item.entityId,
        metadata: item.metadata,
        createdAt: item.createdAt,
        actor: item.actor,
        workspace: item.workspace,
        board: item.board,
        card: item.card,
      })),
    };
  },
};

