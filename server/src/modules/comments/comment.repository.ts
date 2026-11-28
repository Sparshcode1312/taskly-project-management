import { ActivityAction } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { publicUserSummarySelect } from '../shared/access.service.js';

export const commentRepository = {
  async createInCard(data: {
    cardId: string;
    cardTitle: string;
    boardId: string;
    workspaceId: string;
    authorId: string;
    content: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const comment = await tx.comment.create({
        data: {
          cardId: data.cardId,
          authorId: data.authorId,
          content: data.content,
        },
        include: {
          author: { select: publicUserSummarySelect },
        },
      });

      await tx.activityLog.create({
        data: {
          workspaceId: data.workspaceId,
          boardId: data.boardId,
          cardId: data.cardId,
          actorId: data.authorId,
          action: ActivityAction.COMMENT_ADDED,
          entityType: 'comment',
          entityId: comment.id,
          description: `commented on "${data.cardTitle}"`,
          metadata: { cardTitle: data.cardTitle },
        },
      });

      return comment;
    });
  },

  async findManyByCard(cardId: string, page: number, limit: number) {
    const skip = (page - 1) * limit;
    const where = { cardId };

    const [items, total] = await Promise.all([
      prisma.comment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          author: { select: publicUserSummarySelect },
        },
      }),
      prisma.comment.count({ where }),
    ]);

    return { items, total };
  },

  async updateContent(data: {
    commentId: string;
    cardId: string;
    cardTitle: string;
    boardId: string;
    workspaceId: string;
    actorId: string;
    content: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.comment.update({
        where: { id: data.commentId },
        data: { content: data.content },
        include: {
          author: { select: publicUserSummarySelect },
        },
      });

      await tx.activityLog.create({
        data: {
          workspaceId: data.workspaceId,
          boardId: data.boardId,
          cardId: data.cardId,
          actorId: data.actorId,
          action: ActivityAction.COMMENT_UPDATED,
          entityType: 'comment',
          entityId: updated.id,
          description: `edited a comment on "${data.cardTitle}"`,
          metadata: { cardTitle: data.cardTitle },
        },
      });

      return updated;
    });
  },

  async deleteById(data: {
    commentId: string;
    cardId: string;
    cardTitle: string;
    boardId: string;
    workspaceId: string;
    actorId: string;
  }) {
    return prisma.$transaction(async (tx) => {
      await tx.comment.delete({ where: { id: data.commentId } });

      await tx.activityLog.create({
        data: {
          workspaceId: data.workspaceId,
          boardId: data.boardId,
          cardId: data.cardId,
          actorId: data.actorId,
          action: ActivityAction.COMMENT_DELETED,
          entityType: 'comment',
          entityId: data.commentId,
          description: `deleted a comment on "${data.cardTitle}"`,
          metadata: { cardTitle: data.cardTitle },
        },
      });

      return { id: data.commentId, cardId: data.cardId };
    });
  },
};

