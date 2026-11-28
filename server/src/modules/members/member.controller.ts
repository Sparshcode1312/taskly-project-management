import type { Request, Response } from 'express';
import { sendSuccess } from '../../utils/api-response.js';
import { AppError } from '../../utils/app-error.js';
import type {
  MemberIdParam,
  MemberSearchQuery,
  TransferOwnershipBody,
  UpdateMemberRoleBody,
} from '../../validators/member.validator.js';
import type { WorkspaceIdParam } from '../../validators/workspace.validator.js';
import { memberService } from './member.service.js';

function getAuthenticatedUserId(req: Request): string {
  if (!req.user) {
    throw AppError.unauthorized('Authentication required');
  }
  return req.user.id;
}

export const memberController = {
  async list(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { workspaceId } = req.params as WorkspaceIdParam;
    const { q } = req.query as MemberSearchQuery;
    const result = await memberService.listMembers(workspaceId, userId, q);
    sendSuccess(res, result);
  },

  async updateRole(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { workspaceId, memberId } = req.params as MemberIdParam;
    const body = req.body as UpdateMemberRoleBody;
    const member = await memberService.changeMemberRole(workspaceId, memberId, userId, body);
    sendSuccess(res, { member }, 200, 'Member role updated successfully');
  },

  async remove(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { workspaceId, memberId } = req.params as MemberIdParam;
    const deleted = await memberService.removeMember(workspaceId, memberId, userId);
    sendSuccess(res, { deleted }, 200, 'Member removed successfully');
  },

  async transferOwnership(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { workspaceId } = req.params as WorkspaceIdParam;
    const body = req.body as TransferOwnershipBody;
    const workspace = await memberService.transferOwnership(workspaceId, userId, body);
    sendSuccess(res, { workspace }, 200, 'Workspace ownership transferred successfully');
  },
};

