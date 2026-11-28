import { Router } from 'express';
import { authRoutes } from '../modules/auth/auth.routes.js';
import { boardRoutes } from '../modules/boards/board.routes.js';
import { cardRoutes } from '../modules/cards/card.routes.js';
import { commentRoutes } from '../modules/comments/comment.routes.js';
import { dashboardRoutes } from '../modules/dashboard/dashboard.routes.js';
import { healthRoutes } from '../modules/health/health.routes.js';
import { invitationRoutes } from '../modules/invitations/invitation.routes.js';
import { labelRoutes } from '../modules/labels/label.routes.js';
import { listRoutes } from '../modules/lists/list.routes.js';
import { workspaceRoutes } from '../modules/workspaces/workspace.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/workspaces', workspaceRoutes);
router.use('/invitations', invitationRoutes);
router.use('/boards', boardRoutes);
router.use('/lists', listRoutes);
router.use('/cards', cardRoutes);
router.use('/comments', commentRoutes);
router.use('/labels', labelRoutes);

export const apiRouter = router;
