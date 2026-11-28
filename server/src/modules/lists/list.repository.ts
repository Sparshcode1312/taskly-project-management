import { ActivityAction } from '@prisma/client';
import { prisma } from '../../config/prisma.js';

export const listRepository = {
  async createInBoard(data: {
    boardId: string;
    workspaceId: string;
    actorId: string;
    title: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const aggregate = await tx.list.aggregate({
        where: { boardId: data.boardId, isArchived: false },
        _max: { position: true },
      });

      const nextPosition = (aggregate._max.position ?? -1) + 1;

      const list = await tx.list.create({
        data: {
          boardId: data.boardId,
          title: data.title,
          position: nextPosition,
        },
        include: {
          _count: {
            select: { cards: { where: { isArchived: false } } },
          },
        },
      });

      await tx.activityLog.create({
        data: {
          workspaceId: data.workspaceId,
          boardId: data.boardId,
          actorId: data.actorId,
          action: ActivityAction.LIST_CREATED,
          entityType: 'list',
          entityId: list.id,
          description: `added list "${list.title}"`,
          metadata: { title: list.title },
        },
      });

      return list;
    });
  },

  async updateTitle(data: {
    listId: string;
    boardId: string;
    workspaceId: string;
    actorId: string;
    title: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.list.update({
        where: { id: data.listId },
        data: { title: data.title },
        include: {
          _count: {
            select: { cards: { where: { isArchived: false } } },
          },
        },
      });

      await tx.activityLog.create({
        data: {
          workspaceId: data.workspaceId,
          boardId: data.boardId,
          actorId: data.actorId,
          action: ActivityAction.LIST_UPDATED,
          entityType: 'list',
          entityId: updated.id,
          description: `renamed list to "${updated.title}"`,
          metadata: { title: updated.title },
        },
      });

      return updated;
    });
  },

  async deleteAndNormalize(data: {
    listId: string;
    boardId: string;
    workspaceId: string;
    actorId: string;
    title: string;
  }) {
    return prisma.$transaction(async (tx) => {
      await tx.list.delete({ where: { id: data.listId } });

      const remaining = await tx.list.findMany({
        where: { boardId: data.boardId, isArchived: false },
        orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
        select: { id: true, position: true },
      });

      await Promise.all(
        remaining.map((item, index) =>
          item.position !== index
            ? tx.list.update({ where: { id: item.id }, data: { position: index } })
            : Promise.resolve()
        )
      );

      await tx.activityLog.create({
        data: {
          workspaceId: data.workspaceId,
          boardId: data.boardId,
          actorId: data.actorId,
          action: ActivityAction.LIST_ARCHIVED,
          entityType: 'list',
          entityId: data.listId,
          description: `deleted list "${data.title}"`,
          metadata: { title: data.title, deleted: true },
        },
      });

      return { id: data.listId, boardId: data.boardId };
    });
  },

  async reorderInBoard(data: {
    listId: string;
    boardId: string;
    workspaceId: string;
    actorId: string;
    targetPosition: number;
  }) {
    return prisma.$transaction(async (tx) => {
      const lists = await tx.list.findMany({
        where: { boardId: data.boardId, isArchived: false },
        orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
        select: { id: true, position: true, title: true },
      });

      const currentIndex = lists.findIndex((item) => item.id === data.listId);
      if (currentIndex === -1) {
        return [];
      }

      const [moved] = lists.splice(currentIndex, 1);
      const clampedIndex = Math.max(0, Math.min(data.targetPosition, lists.length));
      lists.splice(clampedIndex, 0, moved);

      await Promise.all(
        lists.map((item, index) =>
          item.position !== index
            ? tx.list.update({ where: { id: item.id }, data: { position: index } })
            : Promise.resolve()
        )
      );

      await tx.activityLog.create({
        data: {
          workspaceId: data.workspaceId,
          boardId: data.boardId,
          actorId: data.actorId,
          action: ActivityAction.LIST_MOVED,
          entityType: 'list',
          entityId: data.listId,
          description: `moved list "${moved.title}"`,
          metadata: { title: moved.title, position: clampedIndex },
        },
      });

      return lists.map((item, index) => ({
        id: item.id,
        position: index,
      }));
    });
  },
};

