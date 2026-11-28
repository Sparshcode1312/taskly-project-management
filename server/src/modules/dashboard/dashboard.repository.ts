import { BoardVisibility, type Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { publicUserSummarySelect } from '../shared/access.service.js';

function accessibleBoardWhere(userId: string, q?: string): Prisma.BoardWhereInput {
  return {
    isArchived: false,
    workspace: {
      members: { some: { userId } },
    },
    OR: [
      { visibility: BoardVisibility.WORKSPACE },
      {
        visibility: BoardVisibility.PRIVATE,
        OR: [
          { members: { some: { userId } } },
          { workspace: { ownerId: userId } },
        ],
      },
    ],
    ...(q
      ? {
          AND: [
            {
              OR: [
                { title: { contains: q, mode: 'insensitive' } },
                { description: { contains: q, mode: 'insensitive' } },
              ],
            },
          ],
        }
      : {}),
  };
}

export const dashboardRepository = {
  async getDashboardData(params: { userId: string; q?: string; page: number; limit: number }) {
    const { userId, q, page, limit } = params;
    const skip = (page - 1) * limit;

    const boardAccessWhere = accessibleBoardWhere(userId);
    const filteredBoardWhere = accessibleBoardWhere(userId, q);

    const boardInclude = {
      workspace: { select: { id: true, name: true, slug: true } },
      createdBy: { select: publicUserSummarySelect },
      stars: {
        where: { userId },
        select: { userId: true },
        take: 1,
      },
      _count: {
        select: {
          lists: { where: { isArchived: false } },
        },
      },
    } satisfies Prisma.BoardInclude;

    const [
      workspaces,
      totalAccessibleBoards,
      filteredBoards,
      filteredBoardsTotal,
      starredBoards,
      recentVisits,
      recentActivity,
    ] = await Promise.all([
      prisma.workspace.findMany({
        where: { members: { some: { userId } } },
        orderBy: { createdAt: 'desc' },
        include: {
          members: {
            where: { userId },
            select: { role: true },
            take: 1,
          },
          _count: {
            select: {
              members: true,
              boards: { where: { isArchived: false } },
            },
          },
        },
      }),
      prisma.board.count({ where: boardAccessWhere }),
      prisma.board.findMany({
        where: filteredBoardWhere,
        orderBy: [{ updatedAt: 'desc' }],
        skip,
        take: limit,
        include: boardInclude,
      }),
      prisma.board.count({ where: filteredBoardWhere }),
      prisma.board.findMany({
        where: {
          ...boardAccessWhere,
          stars: { some: { userId } },
        },
        orderBy: { updatedAt: 'desc' },
        take: 12,
        include: boardInclude,
      }),
      prisma.boardVisit.findMany({
        where: {
          userId,
          board: boardAccessWhere,
        },
        orderBy: { visitedAt: 'desc' },
        take: 6,
        include: {
          board: {
            include: boardInclude,
          },
        },
      }),
      prisma.activityLog.findMany({
        where: {
          workspace: {
            members: { some: { userId } },
          },
          OR: [{ boardId: null }, { board: boardAccessWhere }],
        },
        orderBy: { createdAt: 'desc' },
        take: 15,
        include: {
          actor: { select: publicUserSummarySelect },
          workspace: { select: { id: true, name: true } },
          board: { select: { id: true, title: true } },
          card: { select: { id: true, title: true } },
        },
      }),
    ]);

    return {
      workspaces,
      totalAccessibleBoards,
      filteredBoards,
      filteredBoardsTotal,
      starredBoards,
      recentVisits,
      recentActivity,
    };
  },
};

