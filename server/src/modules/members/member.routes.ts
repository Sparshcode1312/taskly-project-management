import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../middleware/validate.middleware.js';
import { asyncHandler } from '../../utils/async-handler.js';
import {
  memberIdParamSchema,
  memberSearchQuerySchema,
  transferOwnershipSchema,
  updateMemberRoleSchema,
} from '../../validators/member.validator.js';
import { authorizeWorkspace } from '../permissions/permissions.middleware.js';
import { memberController } from './member.controller.js';

const workspaceMemberRouter = Router({ mergeParams: true });
workspaceMemberRouter.use(requireAuth);

workspaceMemberRouter.get(
  '/',
  authorizeWorkspace('WORKSPACE_VIEW'),
  validateQuery(memberSearchQuerySchema),
  asyncHandler(memberController.list)
);

workspaceMemberRouter.patch(
  '/:memberId/role',
  validateParams(memberIdParamSchema),
  authorizeWorkspace('MEMBERS_MANAGE'),
  validateBody(updateMemberRoleSchema),
  asyncHandler(memberController.updateRole)
);

workspaceMemberRouter.delete(
  '/:memberId',
  validateParams(memberIdParamSchema),
  authorizeWorkspace('MEMBERS_MANAGE'),
  asyncHandler(memberController.remove)
);

const transferOwnershipRouter = Router({ mergeParams: true });
transferOwnershipRouter.use(requireAuth);
transferOwnershipRouter.post(
  '/',
  authorizeWorkspace('OWNERSHIP_TRANSFER'),
  validateBody(transferOwnershipSchema),
  asyncHandler(memberController.transferOwnership)
);

export const workspaceMemberRoutes = workspaceMemberRouter;
export const transferOwnershipRoutes = transferOwnershipRouter;

