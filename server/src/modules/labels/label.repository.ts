import { ActivityAction } from '@prisma/client';
import { prisma } from '../../config/prisma.js';

export const labelRepository = {
  async findByBoardAndName(boardId: string, name: string) {
    return prisma.label.findUnique({
      where: {
        boardId_name: { boardId, name },
      },
    });
  },

  async findById(labelId: string) {
    return prisma.label.findUnique({
      where: { id: labelId },
    });
  },

  async createInBoard(data: {
    boardId: string;
    workspaceId: string;
    actorId: string;
    name: string;
    color: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const label = await tx.label.create({
        data: {
          boardId: data.boardId,
          name: data.name,
          color: data.color,
        },
      });

      await tx.activityLog.create({
        data: {
          workspaceId: data.workspaceId,
          boardId: data.boardId,
          actorId: data.actorId,
          action: ActivityAction.LABEL_CREATED,
          entityType: 'label',
          entityId: label.id,
          description: `created label "${label.name}"`,
          metadata: { name: label.name, color: label.color },
        },
      });

      return label;
    });
  },

  async findManyByBoard(boardId: string) {
    return prisma.label.findMany({
      where: { boardId },
      orderBy: { name: 'asc' },
    });
  },

  async updateById(data: {
    labelId: string;
    boardId: string;
    workspaceId: string;
    actorId: string;
    name?: string;
    color?: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.label.update({
        where: { id: data.labelId },
        data: {
          ...(data.name !== undefined ? { name: data.name } : {}),
          ...(data.color !== undefined ? { color: data.color } : {}),
        },
      });

      await tx.activityLog.create({
        data: {
          workspaceId: data.workspaceId,
          boardId: data.boardId,
          actorId: data.actorId,
          action: ActivityAction.LABEL_UPDATED,
          entityType: 'label',
          entityId: updated.id,
          description: `updated label "${updated.name}"`,
          metadata: { name: updated.name, color: updated.color },
        },
      });

      return updated;
    });
  },

  async deleteById(data: {
    labelId: string;
    boardId: string;
    workspaceId: string;
    actorId: string;
    name: string;
  }) {
    return prisma.$transaction(async (tx) => {
      await tx.label.delete({ where: { id: data.labelId } });

      await tx.activityLog.create({
        data: {
          workspaceId: data.workspaceId,
          boardId: data.boardId,
          actorId: data.actorId,
          action: ActivityAction.LABEL_DELETED,
          entityType: 'label',
          entityId: data.labelId,
          description: `deleted label "${data.name}"`,
          metadata: { name: data.name },
        },
      });

      return { id: data.labelId, boardId: data.boardId };
    });
  },

  async findCardLabel(cardId: string, labelId: string) {
    return prisma.cardLabel.findUnique({
      where: {
        cardId_labelId: { cardId, labelId },
      },
    });
  },

  async attachToCard(data: {
    cardId: string;
    cardTitle: string;
    labelId: string;
    labelName: string;
    boardId: string;
    workspaceId: string;
    actorId: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.cardLabel.findUnique({
        where: { cardId_labelId: { cardId: data.cardId, labelId: data.labelId } },
      });

      if (!existing) {
        await tx.cardLabel.create({
          data: {
            cardId: data.cardId,
            labelId: data.labelId,
          },
        });

        await tx.activityLog.create({
          data: {
            workspaceId: data.workspaceId,
            boardId: data.boardId,
            cardId: data.cardId,
            actorId: data.actorId,
            action: ActivityAction.LABEL_ATTACHED,
            entityType: 'card_label',
            entityId: `${data.cardId}:${data.labelId}`,
            description: `assigned label "${data.labelName}" to "${data.cardTitle}"`,
            metadata: { labelName: data.labelName, cardTitle: data.cardTitle },
          },
        });
      }

      return { cardId: data.cardId, labelId: data.labelId };
    });
  },

  async detachFromCard(data: {
    cardId: string;
    cardTitle: string;
    labelId: string;
    labelName: string;
    boardId: string;
    workspaceId: string;
    actorId: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.cardLabel.findUnique({
        where: { cardId_labelId: { cardId: data.cardId, labelId: data.labelId } },
      });

      if (existing) {
        await tx.cardLabel.delete({
          where: { cardId_labelId: { cardId: data.cardId, labelId: data.labelId } },
        });

        await tx.activityLog.create({
          data: {
            workspaceId: data.workspaceId,
            boardId: data.boardId,
            cardId: data.cardId,
            actorId: data.actorId,
            action: ActivityAction.LABEL_DETACHED,
            entityType: 'card_label',
            entityId: `${data.cardId}:${data.labelId}`,
            description: `removed label "${data.labelName}" from "${data.cardTitle}"`,
            metadata: { labelName: data.labelName, cardTitle: data.cardTitle },
          },
        });
      }

      return { cardId: data.cardId, labelId: data.labelId };
    });
  },
};

