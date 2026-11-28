import { accessService } from '../shared/access.service.js';
import { activityRepository } from './activity.repository.js';

export const activityService = {
  async listBoardActivity(boardId: string, userId: string, page: number, limit: number) {
    await accessService.requireBoardAction(boardId, userId, 'ACTIVITY_VIEW');

    const { items, total } = await activityRepository.findManyByBoard(boardId, page, limit);

    return {
      activities: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },
};

