import crypto from 'node:crypto';
import { InvitationStatus, WorkspaceRole } from '@prisma/client';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/app-error.js';
import type { CreateInvitationBody } from '../../validators/invitation.validator.js';
import { accessService } from '../shared/access.service.js';
import { invitationRepository } from './invitation.repository.js';

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function generateTokenPair(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashInvitationToken(rawToken);
  return { rawToken, tokenHash };
}

export function hashInvitationToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function buildDevInviteUrl(rawToken: string): string | undefined {
  if (env.NODE_ENV === 'production') {
    return undefined;
  }
  return `${env.CLIENT_URL}/invitations/accept?token=${rawToken}`;
}

function mapPublicInvitation(
  invitation: {
    id: string;
    workspaceId: string;
    email: string;
    role: WorkspaceRole;
    status: InvitationStatus;
    expiresAt: Date;
    acceptedAt: Date | null;
    createdAt: Date;
    invitedBy: { id: string; name: string; email: string; avatarUrl: string | null };
  },
  devInviteUrl?: string
) {
  const effectiveStatus =
    invitation.status === InvitationStatus.PENDING &&
    invitation.expiresAt.getTime() <= Date.now()
      ? InvitationStatus.EXPIRED
      : invitation.status;

  return {
    id: invitation.id,
    workspaceId: invitation.workspaceId,
    email: invitation.email,
    role: invitation.role,
    status: effectiveStatus,
    expiresAt: invitation.expiresAt,
    acceptedAt: invitation.acceptedAt,
    createdAt: invitation.createdAt,
    invitedBy: invitation.invitedBy,
    ...(devInviteUrl ? { devInviteUrl } : {}),
  };
}

export const invitationService = {
  async inviteMember(
    workspaceId: string,
    actorId: string,
    input: CreateInvitationBody
  ) {
    await accessService.requireWorkspaceAction(workspaceId, actorId, 'MEMBERS_MANAGE');

    const existingMember = await invitationRepository.findMemberByEmail(
      workspaceId,
      input.email
    );
    if (existingMember) {
      throw AppError.conflict(
        'This user is already a member of the workspace',
        'ALREADY_MEMBER'
      );
    }

    const existingPending = await invitationRepository.findPendingByWorkspaceAndEmail(
      workspaceId,
      input.email
    );
    if (existingPending) {
      if (existingPending.expiresAt.getTime() > Date.now()) {
        throw AppError.conflict(
          'A pending invitation already exists for this email',
          'INVITATION_EXISTS'
        );
      }
      await invitationRepository.markExpired(existingPending.id);
    }

    const { rawToken, tokenHash } = generateTokenPair();
    const expiresAt = new Date(Date.now() + INVITATION_TTL_MS);

    const invitation = await invitationRepository.createInvitation({
      workspaceId,
      email: input.email,
      role: input.role as WorkspaceRole,
      tokenHash,
      invitedById: actorId,
      expiresAt,
    });

    return mapPublicInvitation(invitation, buildDevInviteUrl(rawToken));
  },

  async listWorkspaceInvitations(workspaceId: string, actorId: string) {
    await accessService.requireWorkspaceAction(workspaceId, actorId, 'MEMBERS_MANAGE');
    const items = await invitationRepository.findManyByWorkspace(workspaceId);
    return {
      invitations: items.map((item) => mapPublicInvitation(item)),
    };
  },

  async resendInvitation(workspaceId: string, invitationId: string, actorId: string) {
    await accessService.requireWorkspaceAction(workspaceId, actorId, 'MEMBERS_MANAGE');

    const existing = await invitationRepository.findByIdInWorkspace(
      workspaceId,
      invitationId
    );
    if (!existing) {
      throw AppError.notFound('Invitation not found', 'INVITATION_NOT_FOUND');
    }

    if (existing.status === InvitationStatus.ACCEPTED) {
      throw AppError.badRequest(
        'Cannot resend an invitation that has already been accepted',
        undefined,
        'INVITATION_ALREADY_USED'
      );
    }

    if (existing.status === InvitationStatus.REVOKED) {
      throw AppError.badRequest(
        'Cannot resend a revoked invitation',
        undefined,
        'INVITATION_REVOKED'
      );
    }

    const { rawToken, tokenHash } = generateTokenPair();
    const expiresAt = new Date(Date.now() + INVITATION_TTL_MS);

    const refreshed = await invitationRepository.refreshInvitation({
      invitationId: existing.id,
      workspaceId,
      actorId,
      tokenHash,
      expiresAt,
      email: existing.email,
    });

    return mapPublicInvitation(refreshed, buildDevInviteUrl(rawToken));
  },

  async revokeInvitation(workspaceId: string, invitationId: string, actorId: string) {
    await accessService.requireWorkspaceAction(workspaceId, actorId, 'MEMBERS_MANAGE');

    const existing = await invitationRepository.findByIdInWorkspace(
      workspaceId,
      invitationId
    );
    if (!existing) {
      throw AppError.notFound('Invitation not found', 'INVITATION_NOT_FOUND');
    }

    if (existing.status !== InvitationStatus.PENDING) {
      throw AppError.badRequest(
        'Only pending invitations can be cancelled',
        undefined,
        'INVALID_INVITATION_STATUS'
      );
    }

    return invitationRepository.revokeInvitation({
      invitationId: existing.id,
      workspaceId,
      actorId,
      email: existing.email,
    });
  },

  async previewInvitation(rawToken: string) {
    const tokenHash = hashInvitationToken(rawToken);
    const invitation = await invitationRepository.findByTokenHash(tokenHash);

    if (!invitation) {
      throw AppError.notFound('Invalid invitation link', 'INVALID_INVITATION');
    }

    if (invitation.status === InvitationStatus.ACCEPTED) {
      throw AppError.conflict('This invitation has already been used', 'INVITATION_ALREADY_USED');
    }

    if (invitation.status === InvitationStatus.REVOKED) {
      throw AppError.badRequest('This invitation has been cancelled', undefined, 'INVITATION_REVOKED');
    }

    if (
      invitation.status === InvitationStatus.EXPIRED ||
      invitation.expiresAt.getTime() <= Date.now()
    ) {
      if (invitation.status === InvitationStatus.PENDING) {
        await invitationRepository.markExpired(invitation.id);
      }
      throw AppError.badRequest('This invitation has expired', undefined, 'INVITATION_EXPIRED');
    }

    return {
      workspaceName: invitation.workspace.name,
      role: invitation.role,
      invitedByName: invitation.invitedBy.name,
      email: invitation.email,
      expiresAt: invitation.expiresAt,
    };
  },

  async acceptInvitation(
    rawToken: string,
    user: { id: string; name: string; email: string }
  ) {
    const tokenHash = hashInvitationToken(rawToken);
    const invitation = await invitationRepository.findByTokenHash(tokenHash);

    if (!invitation) {
      throw AppError.notFound('Invalid invitation token', 'INVALID_INVITATION');
    }

    if (invitation.status === InvitationStatus.ACCEPTED) {
      throw AppError.conflict(
        'This invitation has already been accepted',
        'INVITATION_ALREADY_USED'
      );
    }

    if (invitation.status === InvitationStatus.REVOKED) {
      throw AppError.badRequest(
        'This invitation has been cancelled',
        undefined,
        'INVITATION_REVOKED'
      );
    }

    if (
      invitation.status === InvitationStatus.EXPIRED ||
      invitation.expiresAt.getTime() <= Date.now()
    ) {
      if (invitation.status === InvitationStatus.PENDING) {
        await invitationRepository.markExpired(invitation.id);
      }
      throw AppError.badRequest(
        'This invitation has expired',
        undefined,
        'INVITATION_EXPIRED'
      );
    }

    if (user.email.toLowerCase() !== invitation.email.toLowerCase()) {
      throw AppError.forbidden(
        'This invitation was sent to a different email address',
        'INVITATION_EMAIL_MISMATCH'
      );
    }

    return invitationRepository.acceptInvitation({
      invitationId: invitation.id,
      workspaceId: invitation.workspaceId,
      userId: user.id,
      userName: user.name,
      role: invitation.role,
    });
  },
};

