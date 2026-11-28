import { WorkspaceRole } from '@prisma/client';
import { AppError } from '../../utils/app-error.js';
import type {
  TransferOwnershipBody,
  UpdateMemberRoleBody,
} from '../../validators/member.validator.js';
import { accessService } from '../shared/access.service.js';
import { memberRepository } from './member.repository.js';

export const memberService = {
  async listMembers(workspaceId: string, userId: string, q?: string) {
    await accessService.requireWorkspaceAction(workspaceId, userId, 'WORKSPACE_VIEW');
    const members = await memberRepository.findMembersByWorkspace(workspaceId, q);

    return {
      members: members.map((member) => ({
        id: member.id,
        workspaceId: member.workspaceId,
        userId: member.userId,
        role: member.role,
        joinedAt: member.joinedAt,
        user: member.user,
      })),
    };
  },

  async changeMemberRole(
    workspaceId: string,
    memberId: string,
    actorId: string,
    input: UpdateMemberRoleBody
  ) {
    const { workspace } = await accessService.requireWorkspaceAction(
      workspaceId,
      actorId,
      'MEMBERS_MANAGE'
    );

    const targetMember = await memberRepository.findMemberById(workspaceId, memberId);
    if (!targetMember) {
      throw AppError.notFound('Workspace member not found', 'MEMBER_NOT_FOUND');
    }

    if (
      targetMember.userId === workspace.ownerId ||
      targetMember.role === WorkspaceRole.OWNER
    ) {
      throw AppError.badRequest(
        'Cannot change the workspace owner role. Use ownership transfer instead.',
        undefined,
        'LAST_OWNER_PROTECTED'
      );
    }

    if (targetMember.userId === actorId) {
      throw AppError.forbidden('You cannot change your own role');
    }

    const updated = await memberRepository.updateRole({
      workspaceId,
      memberId: targetMember.id,
      targetUserName: targetMember.user.name,
      newRole: input.role as WorkspaceRole,
      actorId,
    });

    return {
      id: updated.id,
      workspaceId: updated.workspaceId,
      userId: updated.userId,
      role: updated.role,
      joinedAt: updated.joinedAt,
      user: updated.user,
    };
  },

  async removeMember(workspaceId: string, memberId: string, actorId: string) {
    const { workspace } = await accessService.requireWorkspaceAction(
      workspaceId,
      actorId,
      'MEMBERS_MANAGE'
    );

    const targetMember = await memberRepository.findMemberById(workspaceId, memberId);
    if (!targetMember) {
      throw AppError.notFound('Workspace member not found', 'MEMBER_NOT_FOUND');
    }

    if (
      targetMember.userId === workspace.ownerId ||
      targetMember.role === WorkspaceRole.OWNER
    ) {
      throw AppError.badRequest(
        'Cannot remove the workspace owner. Transfer ownership first.',
        undefined,
        'LAST_OWNER_PROTECTED'
      );
    }

    return memberRepository.removeMember({
      workspaceId,
      memberId: targetMember.id,
      targetUserId: targetMember.userId,
      targetUserName: targetMember.user.name,
      actorId,
    });
  },

  async transferOwnership(
    workspaceId: string,
    actorId: string,
    input: TransferOwnershipBody
  ) {
    const { workspace, membership } = await accessService.requireWorkspaceAction(
      workspaceId,
      actorId,
      'OWNERSHIP_TRANSFER'
    );

    if (workspace.ownerId !== actorId) {
      throw AppError.forbidden('Only the current workspace owner can transfer ownership');
    }

    if (input.newOwnerUserId === actorId) {
      throw AppError.badRequest(
        'You are already the owner of this workspace',
        undefined,
        'INVALID_OWNERSHIP_TRANSFER'
      );
    }

    const targetMember = await memberRepository.findMemberByUserId(
      workspaceId,
      input.newOwnerUserId
    );
    if (!targetMember) {
      throw AppError.badRequest(
        'The selected user must already be a member of this workspace',
        undefined,
        'TARGET_NOT_WORKSPACE_MEMBER'
      );
    }

    return memberRepository.transferOwnership({
      workspaceId,
      currentOwnerId: actorId,
      currentOwnerMemberId: membership.id,
      newOwnerUserId: targetMember.userId,
      newOwnerMemberId: targetMember.id,
      newOwnerName: targetMember.user.name,
    });
  },
};

