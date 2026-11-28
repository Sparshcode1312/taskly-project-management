import { ActivityAction, BoardVisibility, WorkspaceRole } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { publicUserSummarySelect } from '../shared/access.service.js';

export const workspaceRepository = {
  async slugExists(slug: string): Promise<boolean> {
    const existing = await prisma.workspace.findUnique({
      where: { slug },
      select: { id: true },
    });
    return Boolean(existing);
  },

  async createWithOwner(data: {
    name: string;
    slug: string;
    description: string | null;
    ownerId: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const workspace = await tx.workspace.create({
        data: {
          name: data.name,
          slug: data.slug,
          description: data.description,
          ownerId: data.ownerId,
        },
        include: {
          owner: { select: publicUserSummarySelect },
          _count: {
            select: {
              members: true,
              boards: true,
            },
          },
        },
      });

      await tx.workspaceMember.create({
        data: {
          workspaceId: workspace.id,
          userId: data.ownerId,
          role: WorkspaceRole.OWNER,
        },
      });

      await tx.activityLog.create({
        data: {
          workspaceId: workspace.id,
          actorId: data.ownerId,
          action: ActivityAction.WORKSPACE_CREATED,
          entityType: 'workspace',
          entityId: workspace.id,
          metadata: { name: workspace.name },
        },
      });

      return workspace;
    });
  },

  async findManyForUser(userId: string, page: number, limit: number) {
    const skip = (page - 1) * limit;
    const where = {
      members: {
        some: { userId },
      },
    };

    const [items, total] = await Promise.all([
      prisma.workspace.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          owner: { select: publicUserSummarySelect },
          members: {
            where: { userId },
            select: { role: true },
            take: 1,
          },
          _count: {
            select: {
              members: true,
              boards: {
                where: { isArchived: false },
              },
            },
          },
        },
      }),
      prisma.workspace.count({ where }),
    ]);

    return { items, total };
  },

  async findDetailsById(workspaceId: string, userId: string) {
    return prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        owner: { select: publicUserSummarySelect },
        members: {
          orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
          include: {
            user: { select: publicUserSummarySelect },
          },
        },
        boards: {
          where: {
            isArchived: false,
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
          },
          orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
          include: {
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
          },
        },
      },
    });
  },

  async updateById(
    workspaceId: string,
    actorId: string,
    data: { name?: string; description?: string | null }
  ) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.workspace.update({
        where: { id: workspaceId },
        data,
        include: {
          owner: { select: publicUserSummarySelect },
          _count: {
            select: {
              members: true,
              boards: { where: { isArchived: false } },
            },
          },
        },
      });

      await tx.activityLog.create({
        data: {
          workspaceId,
          actorId,
          action: ActivityAction.WORKSPACE_UPDATED,
          entityType: 'workspace',
          entityId: workspaceId,
          metadata: {
            ...(data.name !== undefined ? { name: data.name } : {}),
            ...(data.description !== undefined ? { descriptionUpdated: true } : {}),
          },
        },
      });

      return updated;
    });
  },

  async deleteById(workspaceId: string) {
    return prisma.$transaction(async (tx) => {
      // Explicit safe cleanup inside transaction alongside schema cascades
      await tx.activityLog.deleteMany({ where: { workspaceId } });
      await tx.workspaceMember.deleteMany({ where: { workspaceId } });
      return tx.workspace.delete({
        where: { id: workspaceId },
        select: { id: true, name: true },
      });
    });
  },
};

