import { ActivityAction, WorkspaceRole } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { publicUserSummarySelect } from '../shared/access.service.js';

export const memberRepository = {
  async findMembersByWorkspace(workspaceId: string, q?: string) {
    return prisma.workspaceMember.findMany({
      where: {
        workspaceId,
        ...(q
          ? {
              user: {
                OR: [
                  { name: { contains: q, mode: 'insensitive' } },
                  { email: { contains: q, mode: 'insensitive' } },
                ],
              },
            }
          : {}),
      },
      orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
      include: {
        user: { select: publicUserSummarySelect },
      },
    });
  },

  async findMemberById(workspaceId: string, memberId: string) {
    return prisma.workspaceMember.findFirst({
      where: { id: memberId, workspaceId },
      include: {
        user: { select: publicUserSummarySelect },
      },
    });
  },

  async findMemberByUserId(workspaceId: string, userId: string) {
    return prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: { workspaceId, userId },
      },
      include: {
        user: { select: publicUserSummarySelect },
      },
    });
  },

  async updateRole(data: {
    workspaceId: string;
    memberId: string;
    targetUserName: string;
    newRole: WorkspaceRole;
    actorId: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.workspaceMember.update({
        where: { id: data.memberId },
        data: { role: data.newRole },
        include: {
          user: { select: publicUserSummarySelect },
        },
      });

      await tx.activityLog.create({
        data: {
          workspaceId: data.workspaceId,
          actorId: data.actorId,
          action: ActivityAction.MEMBER_ROLE_UPDATED,
          entityType: 'workspace_member',
          entityId: data.memberId,
          description: `changed ${data.targetUserName}'s role to ${data.newRole}`,
          metadata: { role: data.newRole, userId: updated.userId },
        },
      });

      return updated;
    });
  },

  async removeMember(data: {
    workspaceId: string;
    memberId: string;
    targetUserId: string;
    targetUserName: string;
    actorId: string;
  }) {
    return prisma.$transaction(async (tx) => {
      await tx.boardMember.deleteMany({
        where: {
          userId: data.targetUserId,
          board: { workspaceId: data.workspaceId },
        },
      });

      await tx.card.updateMany({
        where: {
          assigneeId: data.targetUserId,
          list: { board: { workspaceId: data.workspaceId } },
        },
        data: { assigneeId: null },
      });

      await tx.workspaceMember.delete({
        where: { id: data.memberId },
      });

      await tx.activityLog.create({
        data: {
          workspaceId: data.workspaceId,
          actorId: data.actorId,
          action: ActivityAction.MEMBER_REMOVED,
          entityType: 'workspace_member',
          entityId: data.memberId,
          description: `removed ${data.targetUserName} from the workspace`,
          metadata: { userId: data.targetUserId },
        },
      });

      return { id: data.memberId, userId: data.targetUserId };
    });
  },

  async transferOwnership(data: {
    workspaceId: string;
    currentOwnerId: string;
    currentOwnerMemberId: string;
    newOwnerUserId: string;
    newOwnerMemberId: string;
    newOwnerName: string;
  }) {
    return prisma.$transaction(async (tx) => {
      await tx.workspace.update({
        where: { id: data.workspaceId },
        data: { ownerId: data.newOwnerUserId },
      });

      await tx.workspaceMember.update({
        where: { id: data.currentOwnerMemberId },
        data: { role: WorkspaceRole.MEMBER },
      });

      await tx.workspaceMember.update({
        where: { id: data.newOwnerMemberId },
        data: { role: WorkspaceRole.OWNER },
      });

      await tx.activityLog.create({
        data: {
          workspaceId: data.workspaceId,
          actorId: data.currentOwnerId,
          action: ActivityAction.OWNERSHIP_TRANSFERRED,
          entityType: 'workspace',
          entityId: data.workspaceId,
          description: `transferred workspace ownership to ${data.newOwnerName}`,
          metadata: {
            previousOwnerId: data.currentOwnerId,
            newOwnerId: data.newOwnerUserId,
          },
        },
      });

      return tx.workspace.findUnique({
        where: { id: data.workspaceId },
        include: {
          owner: { select: publicUserSummarySelect },
        },
      });
    });
  },
};

