import type { CreateCommentBody, UpdateCommentBody } from '../../validators/comment.validator.js';
import { accessService } from '../shared/access.service.js';
import { commentRepository } from './comment.repository.js';

export const commentService = {
  async createComment(cardId: string, userId: string, input: CreateCommentBody) {
    const { card, board } = await accessService.requireCardAction(
      cardId,
      userId,
      'COMMENT_CREATE'
    );

    return commentRepository.createInCard({
      cardId: card.id,
      cardTitle: card.title,
      boardId: board.id,
      workspaceId: board.workspaceId,
      authorId: userId,
      content: input.content,
    });
  },

  async listComments(cardId: string, userId: string, page: number, limit: number) {
    await accessService.requireCardAction(cardId, userId, 'COMMENT_VIEW', {
      allowArchived: true,
    });

    const { items, total } = await commentRepository.findManyByCard(cardId, page, limit);

    return {
      comments: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },

  async updateComment(commentId: string, userId: string, input: UpdateCommentBody) {
    const { comment, board } = await accessService.requireCommentAccess(commentId, userId, 'edit');

    return commentRepository.updateContent({
      commentId: comment.id,
      cardId: comment.card.id,
      cardTitle: comment.card.title,
      boardId: board.id,
      workspaceId: board.workspaceId,
      actorId: userId,
      content: input.content,
    });
  },

  async deleteComment(commentId: string, userId: string) {
    const { comment, board } = await accessService.requireCommentAccess(
      commentId,
      userId,
      'delete'
    );

    return commentRepository.deleteById({
      commentId: comment.id,
      cardId: comment.card.id,
      cardTitle: comment.card.title,
      boardId: board.id,
      workspaceId: board.workspaceId,
      actorId: userId,
    });
  },
};

