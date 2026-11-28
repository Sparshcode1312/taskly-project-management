import type { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../utils/api-response.js';
import { AppError } from '../../utils/app-error.js';
import type {
  AcceptInvitationBody,
  CreateInvitationBody,
  InvitationIdParam,
  InvitationTokenQuery,
} from '../../validators/invitation.validator.js';
import type { WorkspaceIdParam } from '../../validators/workspace.validator.js';
import { invitationService } from './invitation.service.js';

function getAuthenticatedUser(req: Request) {
  if (!req.user) {
    throw AppError.unauthorized('Authentication required');
  }
  return req.user;
}

export const invitationController = {
  async create(req: Request, res: Response): Promise<void> {
    const user = getAuthenticatedUser(req);
    const { workspaceId } = req.params as WorkspaceIdParam;
    const body = req.body as CreateInvitationBody;
    const invitation = await invitationService.inviteMember(workspaceId, user.id, body);
    sendCreated(res, { invitation }, 'Invitation created successfully');
  },

  async listByWorkspace(req: Request, res: Response): Promise<void> {
    const user = getAuthenticatedUser(req);
    const { workspaceId } = req.params as WorkspaceIdParam;
    const result = await invitationService.listWorkspaceInvitations(workspaceId, user.id);
    sendSuccess(res, result);
  },

  async resend(req: Request, res: Response): Promise<void> {
    const user = getAuthenticatedUser(req);
    const { workspaceId, invitationId } = req.params as InvitationIdParam;
    const invitation = await invitationService.resendInvitation(
      workspaceId,
      invitationId,
      user.id
    );
    sendSuccess(res, { invitation }, 200, 'Invitation refreshed successfully');
  },

  async revoke(req: Request, res: Response): Promise<void> {
    const user = getAuthenticatedUser(req);
    const { workspaceId, invitationId } = req.params as InvitationIdParam;
    const deleted = await invitationService.revokeInvitation(
      workspaceId,
      invitationId,
      user.id
    );
    sendSuccess(res, { invitation: deleted }, 200, 'Invitation cancelled');
  },

  async preview(req: Request, res: Response): Promise<void> {
    const { token } = req.query as InvitationTokenQuery;
    const preview = await invitationService.previewInvitation(token);
    sendSuccess(res, { invitation: preview });
  },

  async accept(req: Request, res: Response): Promise<void> {
    const user = getAuthenticatedUser(req);
    const { token } = req.body as AcceptInvitationBody;
    const accepted = await invitationService.acceptInvitation(token, user);
    sendSuccess(res, accepted, 200, 'Invitation accepted');
  },
};

