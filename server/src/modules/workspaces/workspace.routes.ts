import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../middleware/validate.middleware.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { paginationQuerySchema } from '../../validators/common.validator.js';
import {
  createWorkspaceSchema,
  updateWorkspaceSchema,
  workspaceIdParamSchema,
} from '../../validators/workspace.validator.js';
import { workspaceBoardRoutes } from '../boards/board.routes.js';
import { workspaceInvitationRoutes } from '../invitations/invitation.routes.js';
import {
  transferOwnershipRoutes,
  workspaceMemberRoutes,
} from '../members/member.routes.js';
import { workspaceController } from './workspace.controller.js';

const router = Router();

router.use(requireAuth);

router.post('/', validateBody(createWorkspaceSchema), asyncHandler(workspaceController.create));
router.get('/', validateQuery(paginationQuerySchema), asyncHandler(workspaceController.list));

router.get(
  '/:workspaceId',
  validateParams(workspaceIdParamSchema),
  asyncHandler(workspaceController.getById)
);

router.patch(
  '/:workspaceId',
  validateParams(workspaceIdParamSchema),
  validateBody(updateWorkspaceSchema),
  asyncHandler(workspaceController.update)
);

router.delete(
  '/:workspaceId',
  validateParams(workspaceIdParamSchema),
  asyncHandler(workspaceController.remove)
);

router.use('/:workspaceId/boards', validateParams(workspaceIdParamSchema), workspaceBoardRoutes);
router.use('/:workspaceId/members', validateParams(workspaceIdParamSchema), workspaceMemberRoutes);
router.use(
  '/:workspaceId/invitations',
  validateParams(workspaceIdParamSchema),
  workspaceInvitationRoutes
);
router.use(
  '/:workspaceId/transfer-ownership',
  validateParams(workspaceIdParamSchema),
  transferOwnershipRoutes
);

export const workspaceRoutes = router;

