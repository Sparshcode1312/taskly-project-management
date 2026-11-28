import { prisma } from '../../config/prisma.js';
import { publicUserSummarySelect } from '../shared/access.service.js';

export const activityRepository = {
  async findManyByBoard(boardId: string, page: number, limit: number) {
    const skip = (page - 1) * limit;
    const where = { boardId };

    const [items, total] = await Promise.all([
      prisma.activityLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          actor: { select: publicUserSummarySelect },
          card: { select: { id: true, title: true } },
        },
      }),
      prisma.activityLog.count({ where }),
    ]);

    return { items, total };
  },
};

