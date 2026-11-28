import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../middleware/validate.middleware.js';
import { asyncHandler } from '../../utils/async-handler.js';
import {
  acceptInvitationSchema,
  createInvitationSchema,
  invitationIdParamSchema,
  invitationTokenQuerySchema,
} from '../../validators/invitation.validator.js';
import { authorizeWorkspace } from '../permissions/permissions.middleware.js';
import { invitationController } from './invitation.controller.js';

const workspaceInvitationRouter = Router({ mergeParams: true });
workspaceInvitationRouter.use(requireAuth);

workspaceInvitationRouter.post(
  '/',
  authorizeWorkspace('MEMBERS_MANAGE'),
  validateBody(createInvitationSchema),
  asyncHandler(invitationController.create)
);

workspaceInvitationRouter.get(
  '/',
  authorizeWorkspace('MEMBERS_MANAGE'),
  asyncHandler(invitationController.listByWorkspace)
);

workspaceInvitationRouter.post(
  '/:invitationId/resend',
  validateParams(invitationIdParamSchema),
  authorizeWorkspace('MEMBERS_MANAGE'),
  asyncHandler(invitationController.resend)
);

workspaceInvitationRouter.delete(
  '/:invitationId',
  validateParams(invitationIdParamSchema),
  authorizeWorkspace('MEMBERS_MANAGE'),
  asyncHandler(invitationController.revoke)
);

const invitationRouter = Router();

invitationRouter.get(
  '/preview',
  validateQuery(invitationTokenQuerySchema),
  asyncHandler(invitationController.preview)
);

invitationRouter.post(
  '/accept',
  requireAuth,
  validateBody(acceptInvitationSchema),
  asyncHandler(invitationController.accept)
);

export const workspaceInvitationRoutes = workspaceInvitationRouter;
export const invitationRoutes = invitationRouter;

