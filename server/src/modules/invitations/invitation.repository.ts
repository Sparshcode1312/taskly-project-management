import { ActivityAction, InvitationStatus, WorkspaceRole } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { publicUserSummarySelect } from '../shared/access.service.js';

export const invitationRepository = {
  async findMemberByEmail(workspaceId: string, email: string) {
    return prisma.workspaceMember.findFirst({
      where: {
        workspaceId,
        user: { email },
      },
      select: { id: true, userId: true },
    });
  },

  async findPendingByWorkspaceAndEmail(workspaceId: string, email: string) {
    return prisma.workspaceInvitation.findFirst({
      where: {
        workspaceId,
        email,
        status: InvitationStatus.PENDING,
      },
    });
  },

  async markExpired(invitationId: string) {
    return prisma.workspaceInvitation.update({
      where: { id: invitationId },
      data: { status: InvitationStatus.EXPIRED },
    });
  },

  async createInvitation(data: {
    workspaceId: string;
    email: string;
    role: WorkspaceRole;
    tokenHash: string;
    invitedById: string;
    expiresAt: Date;
  }) {
    return prisma.$transaction(async (tx) => {
      const invitation = await tx.workspaceInvitation.create({
        data: {
          workspaceId: data.workspaceId,
          email: data.email,
          role: data.role,
          tokenHash: data.tokenHash,
          invitedById: data.invitedById,
          expiresAt: data.expiresAt,
          status: InvitationStatus.PENDING,
        },
        include: {
          invitedBy: { select: publicUserSummarySelect },
        },
      });

      await tx.activityLog.create({
        data: {
          workspaceId: data.workspaceId,
          actorId: data.invitedById,
          action: ActivityAction.INVITATION_SENT,
          entityType: 'workspace_invitation',
          entityId: invitation.id,
          description: `invited ${data.email} as ${data.role}`,
          metadata: { email: data.email, role: data.role },
        },
      });

      return invitation;
    });
  },

  async findManyByWorkspace(workspaceId: string) {
    return prisma.workspaceInvitation.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
      include: {
        invitedBy: { select: publicUserSummarySelect },
      },
    });
  },

  async findByIdInWorkspace(workspaceId: string, invitationId: string) {
    return prisma.workspaceInvitation.findFirst({
      where: { id: invitationId, workspaceId },
      include: {
        invitedBy: { select: publicUserSummarySelect },
      },
    });
  },

  async findByTokenHash(tokenHash: string) {
    return prisma.workspaceInvitation.findUnique({
      where: { tokenHash },
      include: {
        workspace: {
          select: { id: true, name: true, slug: true },
        },
        invitedBy: { select: publicUserSummarySelect },
      },
    });
  },

  async refreshInvitation(data: {
    invitationId: string;
    workspaceId: string;
    actorId: string;
    tokenHash: string;
    expiresAt: Date;
    email: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.workspaceInvitation.update({
        where: { id: data.invitationId },
        data: {
          tokenHash: data.tokenHash,
          status: InvitationStatus.PENDING,
          expiresAt: data.expiresAt,
        },
        include: {
          invitedBy: { select: publicUserSummarySelect },
        },
      });

      await tx.activityLog.create({
        data: {
          workspaceId: data.workspaceId,
          actorId: data.actorId,
          action: ActivityAction.INVITATION_SENT,
          entityType: 'workspace_invitation',
          entityId: updated.id,
          description: `resent invitation to ${data.email}`,
          metadata: { email: data.email, resent: true },
        },
      });

      return updated;
    });
  },

  async revokeInvitation(data: {
    invitationId: string;
    workspaceId: string;
    actorId: string;
    email: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.workspaceInvitation.update({
        where: { id: data.invitationId },
        data: { status: InvitationStatus.REVOKED },
      });

      await tx.activityLog.create({
        data: {
          workspaceId: data.workspaceId,
          actorId: data.actorId,
          action: ActivityAction.INVITATION_REVOKED,
          entityType: 'workspace_invitation',
          entityId: updated.id,
          description: `revoked invitation for ${data.email}`,
          metadata: { email: data.email },
        },
      });

      return { id: updated.id, status: updated.status };
    });
  },

  async acceptInvitation(data: {
    invitationId: string;
    workspaceId: string;
    userId: string;
    userName: string;
    role: WorkspaceRole;
  }) {
    return prisma.$transaction(async (tx) => {
      const existingMember = await tx.workspaceMember.findUnique({
        where: {
          workspaceId_userId: {
            workspaceId: data.workspaceId,
            userId: data.userId,
          },
        },
      });

      if (!existingMember) {
        await tx.workspaceMember.create({
          data: {
            workspaceId: data.workspaceId,
            userId: data.userId,
            role: data.role,
          },
        });
      }

      const accepted = await tx.workspaceInvitation.update({
        where: { id: data.invitationId },
        data: {
          status: InvitationStatus.ACCEPTED,
          acceptedAt: new Date(),
        },
      });

      await tx.activityLog.create({
        data: {
          workspaceId: data.workspaceId,
          actorId: data.userId,
          action: ActivityAction.INVITATION_ACCEPTED,
          entityType: 'workspace_invitation',
          entityId: accepted.id,
          description: `${data.userName} joined the workspace as ${data.role}`,
          metadata: { role: data.role },
        },
      });

      return {
        workspaceId: data.workspaceId,
        role: existingMember?.role ?? data.role,
      };
    });
  },
};

