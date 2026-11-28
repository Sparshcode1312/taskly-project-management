import { ActivityAction, BoardRole, BoardVisibility, CardStatus, type Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import type { BoardDetailFilterQuery } from '../../validators/board.validator.js';
import { publicUserSummarySelect } from '../shared/access.service.js';

function buildCardFilterWhere(filters?: BoardDetailFilterQuery): Prisma.CardWhereInput {
  const isArchived = filters?.archived ?? false;
  const where: Prisma.CardWhereInput = {
    isArchived,
  };

  if (filters?.q) {
    where.title = { contains: filters.q, mode: 'insensitive' };
  }

  if (filters?.priority) {
    where.priority = filters.priority;
  }

  if (filters?.labelId) {
    where.labels = { some: { labelId: filters.labelId } };
  }

  if (filters?.due) {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(todayStart);
    todayEnd.setDate(todayEnd.getDate() + 1);

    if (filters.due === 'none') {
      where.dueDate = null;
    } else if (filters.due === 'overdue') {
      where.dueDate = { lt: todayStart };
      where.status = { not: CardStatus.DONE };
    } else if (filters.due === 'today') {
      where.dueDate = { gte: todayStart, lt: todayEnd };
    } else if (filters.due === 'week') {
      const weekEnd = new Date(todayStart);
      weekEnd.setDate(weekEnd.getDate() + 7);
      where.dueDate = { gte: todayStart, lt: weekEnd };
    }
  }

  return where;
}

export const boardRepository = {
  async createInWorkspace(data: {
    workspaceId: string;
    title: string;
    description: string | null;
    background: string;
    visibility: BoardVisibility;
    createdById: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const aggregate = await tx.board.aggregate({
        where: { workspaceId: data.workspaceId, isArchived: false },
        _max: { position: true },
      });

      const nextPosition = (aggregate._max.position ?? -1) + 1;

      const board = await tx.board.create({
        data: {
          workspaceId: data.workspaceId,
          title: data.title,
          description: data.description,
          background: data.background,
          visibility: data.visibility,
          position: nextPosition,
          createdById: data.createdById,
        },
        include: {
          workspace: {
            select: { id: true, name: true, slug: true },
          },
          createdBy: { select: publicUserSummarySelect },
          _count: {
            select: {
              lists: { where: { isArchived: false } },
            },
          },
        },
      });

      await tx.boardMember.create({
        data: {
          boardId: board.id,
          userId: data.createdById,
          role: BoardRole.ADMIN,
        },
      });

      await tx.activityLog.create({
        data: {
          workspaceId: data.workspaceId,
          boardId: board.id,
          actorId: data.createdById,
          action: ActivityAction.BOARD_CREATED,
          entityType: 'board',
          entityId: board.id,
          description: `created board "${board.title}"`,
          metadata: { title: board.title },
        },
      });

      return board;
    });
  },

  async findManyInWorkspace(params: {
    workspaceId: string;
    userId: string;
    q?: string;
    starred?: boolean;
    page: number;
    limit: number;
  }) {
    const skip = (params.page - 1) * params.limit;

    const where: Prisma.BoardWhereInput = {
      workspaceId: params.workspaceId,
      isArchived: false,
      OR: [
        { visibility: BoardVisibility.WORKSPACE },
        {
          visibility: BoardVisibility.PRIVATE,
          OR: [
            { members: { some: { userId: params.userId } } },
            { workspace: { ownerId: params.userId } },
          ],
        },
      ],
      ...(params.q
        ? {
            AND: [
              {
                OR: [
                  { title: { contains: params.q, mode: 'insensitive' } },
                  { description: { contains: params.q, mode: 'insensitive' } },
                ],
              },
            ],
          }
        : {}),
      ...(params.starred === true
        ? { stars: { some: { userId: params.userId } } }
        : params.starred === false
          ? { stars: { none: { userId: params.userId } } }
          : {}),
    };

    const [items, total] = await Promise.all([
      prisma.board.findMany({
        where,
        orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
        skip,
        take: params.limit,
        include: {
          workspace: { select: { id: true, name: true, slug: true } },
          createdBy: { select: publicUserSummarySelect },
          stars: {
            where: { userId: params.userId },
            select: { userId: true },
            take: 1,
          },
          _count: {
            select: {
              lists: { where: { isArchived: false } },
            },
          },
        },
      }),
      prisma.board.count({ where }),
    ]);

    return { items, total };
  },

  async findFullBoardById(
    boardId: string,
    userId: string,
    filters?: BoardDetailFilterQuery
  ) {
    const cardWhere = buildCardFilterWhere(filters);

    return prisma.board.findUnique({
      where: { id: boardId },
      include: {
        workspace: {
          select: {
            id: true,
            name: true,
            slug: true,
            owner: { select: publicUserSummarySelect },
            members: {
              orderBy: { joinedAt: 'asc' },
              include: {
                user: { select: publicUserSummarySelect },
              },
            },
          },
        },
        createdBy: { select: publicUserSummarySelect },
        stars: {
          where: { userId },
          select: { userId: true },
          take: 1,
        },
        labels: {
          orderBy: { name: 'asc' },
          select: {
            id: true,
            boardId: true,
            name: true,
            color: true,
          },
        },
        members: {
          orderBy: { addedAt: 'asc' },
          include: {
            user: { select: publicUserSummarySelect },
          },
        },
        lists: {
          where: { isArchived: false },
          orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
          include: {
            cards: {
              where: cardWhere,
              orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
              include: {
                creator: { select: publicUserSummarySelect },
                assignee: { select: publicUserSummarySelect },
                labels: {
                  include: {
                    label: {
                      select: {
                        id: true,
                        boardId: true,
                        name: true,
                        color: true,
                      },
                    },
                  },
                },
                _count: {
                  select: { comments: true },
                },
              },
            },
          },
        },
      },
    });
  },

  async recordVisit(boardId: string, userId: string) {
    return prisma.boardVisit.upsert({
      where: {
        boardId_userId: { boardId, userId },
      },
      update: {
        visitedAt: new Date(),
      },
      create: {
        boardId,
        userId,
      },
    });
  },

  async updateById(
    boardId: string,
    workspaceId: string,
    actorId: string,
    data: {
      title?: string;
      description?: string | null;
      background?: string;
      visibility?: BoardVisibility;
    }
  ) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.board.update({
        where: { id: boardId },
        data,
        include: {
          workspace: { select: { id: true, name: true, slug: true } },
          createdBy: { select: publicUserSummarySelect },
          stars: {
            where: { userId: actorId },
            select: { userId: true },
            take: 1,
          },
          _count: {
            select: {
              lists: { where: { isArchived: false } },
            },
          },
        },
      });

      await tx.activityLog.create({
        data: {
          workspaceId,
          boardId,
          actorId,
          action: ActivityAction.BOARD_UPDATED,
          entityType: 'board',
          entityId: boardId,
          description: `updated board "${updated.title}"`,
          metadata: {
            ...(data.title !== undefined ? { title: data.title } : {}),
            ...(data.background !== undefined ? { background: data.background } : {}),
          },
        },
      });

      return updated;
    });
  },

  async setStarred(boardId: string, userId: string, starred?: boolean) {
    const existing = await prisma.boardStar.findUnique({
      where: {
        boardId_userId: { boardId, userId },
      },
    });

    const shouldStar = starred !== undefined ? starred : !existing;

    if (shouldStar && !existing) {
      await prisma.boardStar.create({
        data: { boardId, userId },
      });
    } else if (!shouldStar && existing) {
      await prisma.boardStar.delete({
        where: {
          boardId_userId: { boardId, userId },
        },
      });
    }

    return shouldStar;
  },

  async deleteById(boardId: string) {
    return prisma.$transaction(async (tx) => {
      await tx.boardStar.deleteMany({ where: { boardId } });
      await tx.boardVisit.deleteMany({ where: { boardId } });
      await tx.boardMember.deleteMany({ where: { boardId } });
      return tx.board.delete({
        where: { id: boardId },
        select: { id: true, title: true, workspaceId: true },
      });
    });
  },
};
