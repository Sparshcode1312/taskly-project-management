import { ActivityAction, CardPriority, CardStatus } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { publicUserSummarySelect } from '../shared/access.service.js';

const cardLabelsInclude = {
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
} as const;

export const cardRepository = {
  async createInList(data: {
    listId: string;
    boardId: string;
    workspaceId: string;
    creatorId: string;
    assigneeId?: string | null;
    title: string;
    description: string | null;
    priority: CardPriority;
    status: CardStatus;
    dueDate: Date | null;
  }) {
    return prisma.$transaction(async (tx) => {
      const aggregate = await tx.card.aggregate({
        where: { listId: data.listId, isArchived: false },
        _max: { position: true },
      });

      const nextPosition = (aggregate._max.position ?? -1) + 1;

      const card = await tx.card.create({
        data: {
          listId: data.listId,
          creatorId: data.creatorId,
          ...(data.assigneeId !== undefined ? { assigneeId: data.assigneeId } : {}),
          title: data.title,
          description: data.description,
          priority: data.priority,
          status: data.status,
          dueDate: data.dueDate,
          position: nextPosition,
        },
        include: {
          creator: { select: publicUserSummarySelect },
          assignee: { select: publicUserSummarySelect },
          labels: cardLabelsInclude,
          _count: { select: { comments: true } },
        },
      });

      await tx.activityLog.create({
        data: {
          workspaceId: data.workspaceId,
          boardId: data.boardId,
          cardId: card.id,
          actorId: data.creatorId,
          action: ActivityAction.CARD_CREATED,
          entityType: 'card',
          entityId: card.id,
          description: `created card "${card.title}"`,
          metadata: { title: card.title, listId: data.listId },
        },
      });

      return card;
    });
  },

  async findManyInList(listId: string, page: number, limit: number) {
    const skip = (page - 1) * limit;
    const where = { listId, isArchived: false };

    const [items, total] = await Promise.all([
      prisma.card.findMany({
        where,
        orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
        skip,
        take: limit,
        include: {
          creator: { select: publicUserSummarySelect },
          assignee: { select: publicUserSummarySelect },
          labels: cardLabelsInclude,
          _count: { select: { comments: true } },
        },
      }),
      prisma.card.count({ where }),
    ]);

    return { items, total };
  },

  async findArchivedByBoard(boardId: string, page: number, limit: number) {
    const skip = (page - 1) * limit;
    const where = {
      isArchived: true,
      list: { boardId, isArchived: false },
    };

    const [items, total] = await Promise.all([
      prisma.card.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
        include: {
          creator: { select: publicUserSummarySelect },
          assignee: { select: publicUserSummarySelect },
          list: { select: { id: true, title: true } },
          labels: cardLabelsInclude,
          _count: { select: { comments: true } },
        },
      }),
      prisma.card.count({ where }),
    ]);

    return { items, total };
  },

  async findDetailsById(cardId: string) {
    return prisma.card.findUnique({
      where: { id: cardId },
      include: {
        creator: { select: publicUserSummarySelect },
        assignee: { select: publicUserSummarySelect },
        labels: cardLabelsInclude,
        list: {
          select: {
            id: true,
            title: true,
            board: {
              select: {
                id: true,
                title: true,
                workspace: {
                  select: { id: true, name: true },
                },
              },
            },
          },
        },
        comments: {
          orderBy: { createdAt: 'desc' },
          take: 50,
          include: {
            author: { select: publicUserSummarySelect },
          },
        },
        activityLogs: {
          orderBy: { createdAt: 'desc' },
          take: 30,
          include: {
            actor: { select: publicUserSummarySelect },
          },
        },
      },
    });
  },

  async updateById(
    cardId: string,
    boardId: string,
    workspaceId: string,
    actorId: string,
    currentTitle: string,
    data: {
      title?: string;
      description?: string | null;
      priority?: CardPriority;
      status?: CardStatus;
      dueDate?: Date | null;
      assigneeId?: string | null;
    }
  ) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.card.update({
        where: { id: cardId },
        data,
        include: {
          creator: { select: publicUserSummarySelect },
          assignee: { select: publicUserSummarySelect },
          labels: cardLabelsInclude,
          _count: { select: { comments: true } },
        },
      });

      const titleForLog = data.title ?? currentTitle;
      const descriptionText =
        data.assigneeId !== undefined &&
        data.title === undefined &&
        data.description === undefined &&
        data.dueDate === undefined
          ? updated.assignee
            ? `assigned "${titleForLog}" to ${updated.assignee.name}`
            : `unassigned "${titleForLog}"`
          : data.dueDate !== undefined && data.title === undefined && data.description === undefined
            ? data.dueDate === null
              ? `cleared due date on "${titleForLog}"`
              : `changed due date on "${titleForLog}"`
            : `updated card "${titleForLog}"`;

      await tx.activityLog.create({
        data: {
          workspaceId,
          boardId,
          cardId,
          actorId,
          action: ActivityAction.CARD_UPDATED,
          entityType: 'card',
          entityId: cardId,
          description: descriptionText,
          metadata: {
            ...(data.title !== undefined ? { title: data.title } : {}),
            ...(data.priority !== undefined ? { priority: data.priority } : {}),
            ...(data.status !== undefined ? { status: data.status } : {}),
            ...(data.dueDate !== undefined ? { dueDate: data.dueDate?.toISOString() ?? null } : {}),
            ...(data.assigneeId !== undefined ? { assigneeId: data.assigneeId } : {}),
          },
        },
      });

      return updated;
    });
  },

  async duplicateCard(data: {
    sourceCardId: string;
    listId: string;
    boardId: string;
    workspaceId: string;
    actorId: string;
    title: string;
    description: string | null;
    priority: CardPriority;
    status: CardStatus;
    dueDate: Date | null;
  }) {
    return prisma.$transaction(async (tx) => {
      const aggregate = await tx.card.aggregate({
        where: { listId: data.listId, isArchived: false },
        _max: { position: true },
      });

      const nextPosition = (aggregate._max.position ?? -1) + 1;

      const sourceLabels = await tx.cardLabel.findMany({
        where: { cardId: data.sourceCardId },
        select: { labelId: true },
      });

      const duplicated = await tx.card.create({
        data: {
          listId: data.listId,
          creatorId: data.actorId,
          title: data.title,
          description: data.description,
          priority: data.priority,
          status: data.status,
          dueDate: data.dueDate,
          position: nextPosition,
          ...(sourceLabels.length > 0
            ? {
                labels: {
                  create: sourceLabels.map((sl) => ({ labelId: sl.labelId })),
                },
              }
            : {}),
        },
        include: {
          creator: { select: publicUserSummarySelect },
          assignee: { select: publicUserSummarySelect },
          labels: cardLabelsInclude,
          _count: { select: { comments: true } },
        },
      });

      await tx.activityLog.create({
        data: {
          workspaceId: data.workspaceId,
          boardId: data.boardId,
          cardId: duplicated.id,
          actorId: data.actorId,
          action: ActivityAction.CARD_DUPLICATED,
          entityType: 'card',
          entityId: duplicated.id,
          description: `duplicated card "${duplicated.title}"`,
          metadata: { sourceCardId: data.sourceCardId, title: duplicated.title },
        },
      });

      return duplicated;
    });
  },

  async setArchivedState(data: {
    cardId: string;
    listId: string;
    boardId: string;
    workspaceId: string;
    actorId: string;
    title: string;
    archived: boolean;
  }) {
    return prisma.$transaction(async (tx) => {
      let targetPosition = 0;

      if (!data.archived) {
        const aggregate = await tx.card.aggregate({
          where: { listId: data.listId, isArchived: false },
          _max: { position: true },
        });
        targetPosition = (aggregate._max.position ?? -1) + 1;
      }

      const updated = await tx.card.update({
        where: { id: data.cardId },
        data: {
          isArchived: data.archived,
          ...(!data.archived ? { position: targetPosition } : {}),
        },
        include: {
          creator: { select: publicUserSummarySelect },
          assignee: { select: publicUserSummarySelect },
          labels: cardLabelsInclude,
          _count: { select: { comments: true } },
        },
      });

      if (data.archived) {
        const remaining = await tx.card.findMany({
          where: { listId: data.listId, isArchived: false },
          orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
          select: { id: true, position: true },
        });

        await Promise.all(
          remaining.map((item, index) =>
            item.position !== index
              ? tx.card.update({ where: { id: item.id }, data: { position: index } })
              : Promise.resolve()
          )
        );
      }

      await tx.activityLog.create({
        data: {
          workspaceId: data.workspaceId,
          boardId: data.boardId,
          cardId: data.cardId,
          actorId: data.actorId,
          action: data.archived ? ActivityAction.CARD_ARCHIVED : ActivityAction.CARD_RESTORED,
          entityType: 'card',
          entityId: data.cardId,
          description: data.archived
            ? `archived card "${data.title}"`
            : `restored card "${data.title}"`,
          metadata: { title: data.title, archived: data.archived },
        },
      });

      return updated;
    });
  },

  async deleteAndNormalize(data: {
    cardId: string;
    listId: string;
    boardId: string;
    workspaceId: string;
    actorId: string;
    title: string;
  }) {
    return prisma.$transaction(async (tx) => {
      await tx.card.delete({ where: { id: data.cardId } });

      const remaining = await tx.card.findMany({
        where: { listId: data.listId, isArchived: false },
        orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
        select: { id: true, position: true },
      });

      await Promise.all(
        remaining.map((item, index) =>
          item.position !== index
            ? tx.card.update({ where: { id: item.id }, data: { position: index } })
            : Promise.resolve()
        )
      );

      await tx.activityLog.create({
        data: {
          workspaceId: data.workspaceId,
          boardId: data.boardId,
          actorId: data.actorId,
          action: ActivityAction.CARD_DELETED,
          entityType: 'card',
          entityId: data.cardId,
          description: `deleted card "${data.title}"`,
          metadata: { title: data.title, listId: data.listId },
        },
      });

      return { id: data.cardId, listId: data.listId };
    });
  },

  async findListBoard(listId: string) {
    return prisma.list.findUnique({
      where: { id: listId },
      select: { id: true, boardId: true, title: true, isArchived: true },
    });
  },

  async moveAcrossOrWithinLists(data: {
    cardId: string;
    cardTitle: string;
    sourceListId: string;
    sourceListTitle: string;
    targetListId: string;
    targetListTitle: string;
    boardId: string;
    workspaceId: string;
    actorId: string;
    targetPosition: number;
  }) {
    return prisma.$transaction(async (tx) => {
      if (data.sourceListId === data.targetListId) {
        const cards = await tx.card.findMany({
          where: { listId: data.sourceListId, isArchived: false },
          orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
          select: { id: true, position: true },
        });

        const currentIndex = cards.findIndex((c) => c.id === data.cardId);
        if (currentIndex === -1) {
          return null;
        }

        const [moved] = cards.splice(currentIndex, 1);
        const clamped = Math.max(0, Math.min(data.targetPosition, cards.length));
        cards.splice(clamped, 0, moved);

        await Promise.all(
          cards.map((item, index) =>
            item.position !== index
              ? tx.card.update({ where: { id: item.id }, data: { position: index } })
              : Promise.resolve()
          )
        );
      } else {
        const [sourceCards, targetCards] = await Promise.all([
          tx.card.findMany({
            where: {
              listId: data.sourceListId,
              isArchived: false,
              id: { not: data.cardId },
            },
            orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
            select: { id: true, position: true },
          }),
          tx.card.findMany({
            where: {
              listId: data.targetListId,
              isArchived: false,
              id: { not: data.cardId },
            },
            orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
            select: { id: true, position: true },
          }),
        ]);

        const clamped = Math.max(0, Math.min(data.targetPosition, targetCards.length));
        targetCards.splice(clamped, 0, { id: data.cardId, position: -1 });

        await Promise.all([
          ...sourceCards.map((item, index) =>
            item.position !== index
              ? tx.card.update({ where: { id: item.id }, data: { position: index } })
              : Promise.resolve()
          ),
          ...targetCards.map((item, index) =>
            item.id === data.cardId
              ? tx.card.update({
                  where: { id: item.id },
                  data: { listId: data.targetListId, position: index },
                })
              : item.position !== index
                ? tx.card.update({ where: { id: item.id }, data: { position: index } })
                : Promise.resolve()
          ),
        ]);
      }

      const moveDescription =
        data.sourceListId === data.targetListId
          ? `reordered card "${data.cardTitle}" in "${data.targetListTitle}"`
          : `moved card "${data.cardTitle}" from "${data.sourceListTitle}" to "${data.targetListTitle}"`;

      await tx.activityLog.create({
        data: {
          workspaceId: data.workspaceId,
          boardId: data.boardId,
          cardId: data.cardId,
          actorId: data.actorId,
          action: ActivityAction.CARD_MOVED,
          entityType: 'card',
          entityId: data.cardId,
          description: moveDescription,
          metadata: {
            title: data.cardTitle,
            sourceListId: data.sourceListId,
            targetListId: data.targetListId,
            targetListTitle: data.targetListTitle,
            position: data.targetPosition,
          },
        },
      });

      return tx.card.findUnique({
        where: { id: data.cardId },
        include: {
          creator: { select: publicUserSummarySelect },
          assignee: { select: publicUserSummarySelect },
          labels: cardLabelsInclude,
          _count: { select: { comments: true } },
        },
      });
    });
  },
};
