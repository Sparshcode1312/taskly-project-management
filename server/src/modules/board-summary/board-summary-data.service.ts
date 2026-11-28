import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';
import type {
  BoardSummaryActivityData,
  BoardSummaryCardData,
  BoardSummaryCommentData,
  BoardSummaryListData,
  BoardSummarySnapshot,
} from './board-summary.types.js';

const MAX_RECENT_ACTIVITIES = 25;
const MAX_RECENT_COMMENTS = 60;

export const boardSummaryDataService = {
  async collectBoardSnapshot(boardId: string): Promise<BoardSummarySnapshot> {
    const [board, archivedCardsCount, activities] = await Promise.all([
      prisma.board.findUnique({
        where: { id: boardId },
        include: {
          workspace: {
            select: {
              id: true,
              name: true,
              members: {
                select: { userId: true },
              },
            },
          },
          members: {
            select: { userId: true },
          },
          lists: {
            where: { isArchived: false },
            orderBy: { position: 'asc' },
            include: {
              cards: {
                where: { isArchived: false },
                orderBy: { position: 'asc' },
                include: {
                  assignee: {
                    select: { id: true, name: true },
                  },
                  labels: {
                    include: {
                      label: {
                        select: { name: true },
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
      }),
      prisma.card.count({
        where: {
          isArchived: true,
          list: { boardId },
        },
      }),
      prisma.activityLog.findMany({
        where: { boardId },
        orderBy: { createdAt: 'desc' },
        take: MAX_RECENT_ACTIVITIES,
        include: {
          actor: { select: { id: true, name: true } },
          card: { select: { id: true, title: true } },
        },
      }),
    ]);

    if (!board || board.isArchived) {
      throw AppError.notFound('Board not found', 'BOARD_NOT_FOUND');
    }

    const lists: BoardSummaryListData[] = [];
    const cards: BoardSummaryCardData[] = [];
    const cardIds: string[] = [];

    let latestListMs = 0;
    let latestCardMs = 0;
    let totalComments = 0;

    for (const list of board.lists) {
      const listUpdatedMs = list.updatedAt.getTime();
      if (listUpdatedMs > latestListMs) latestListMs = listUpdatedMs;

      const listCards: BoardSummaryCardData[] = list.cards.map((card) => {
        const cardUpdatedMs = card.updatedAt.getTime();
        if (cardUpdatedMs > latestCardMs) latestCardMs = cardUpdatedMs;
        totalComments += card._count.comments;
        cardIds.push(card.id);

        const mapped: BoardSummaryCardData = {
          id: card.id,
          listId: list.id,
          listTitle: list.title,
          title: card.title,
          description: card.description,
          status: card.status,
          priority: card.priority,
          position: card.position,
          dueDate: card.dueDate,
          assignee: card.assignee
            ? { id: card.assignee.id, name: card.assignee.name }
            : null,
          labels: card.labels.map((entry) => entry.label.name),
          commentCount: card._count.comments,
          createdAt: card.createdAt,
          updatedAt: card.updatedAt,
        };
        cards.push(mapped);
        return mapped;
      });

      lists.push({
        id: list.id,
        title: list.title,
        position: list.position,
        updatedAt: list.updatedAt,
        cards: listCards,
      });
    }

    const cardTitleById = new Map(cards.map((c) => [c.id, c.title]));
    const rawComments =
      cardIds.length > 0
        ? await prisma.comment.findMany({
            where: { cardId: { in: cardIds } },
            orderBy: { createdAt: 'desc' },
            take: MAX_RECENT_COMMENTS,
            include: {
              author: { select: { id: true, name: true } },
            },
          })
        : [];

    const recentComments: BoardSummaryCommentData[] = rawComments.map((comment) => ({
      id: comment.id,
      cardId: comment.cardId,
      cardTitle: cardTitleById.get(comment.cardId) ?? 'Card',
      authorName: comment.author.name,
      content: comment.content,
      createdAt: comment.createdAt,
    }));

    const recentActivity: BoardSummaryActivityData[] = activities.map((entry) => ({
      id: entry.id,
      actorName: entry.actor.name,
      action: entry.action,
      entityType: entry.entityType,
      description: entry.description,
      cardTitle: entry.card?.title ?? null,
      createdAt: entry.createdAt,
    }));

    const latestCommentMs = recentComments[0]?.createdAt.getTime() ?? 0;
    const latestActivityId = recentActivity[0]?.id ?? 'none';
    const latestActivityMs = recentActivity[0]?.createdAt.getTime() ?? 0;

    const boardDataVersion = [
      board.updatedAt.getTime(),
      lists.length,
      latestListMs,
      cards.length,
      latestCardMs,
      archivedCardsCount,
      totalComments,
      latestCommentMs,
      latestActivityId,
      latestActivityMs,
    ].join(':');

    const uniqueMemberIds = new Set<string>([
      ...board.workspace.members.map((m) => m.userId),
      ...board.members.map((m) => m.userId),
    ]);

    return {
      board: {
        id: board.id,
        title: board.title,
        description: board.description,
        workspaceName: board.workspace.name,
        updatedAt: board.updatedAt,
        memberCount: uniqueMemberIds.size,
      },
      lists,
      cards,
      archivedCardsCount,
      recentComments,
      recentActivity,
      boardDataVersion,
    };
  },
};

