import type { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../utils/api-response.js';
import { AppError } from '../../utils/app-error.js';
import type { PaginationQuery } from '../../validators/common.validator.js';
import type {
  CreateWorkspaceBody,
  UpdateWorkspaceBody,
  WorkspaceIdParam,
} from '../../validators/workspace.validator.js';
import { workspaceService } from './workspace.service.js';

function getAuthenticatedUserId(req: Request): string {
  if (!req.user) {
    throw AppError.unauthorized('Authentication required');
  }
  return req.user.id;
}

export const workspaceController = {
  async create(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const body = req.body as CreateWorkspaceBody;
    const workspace = await workspaceService.createWorkspace(userId, body);
    sendCreated(res, { workspace }, 'Workspace created successfully');
  },

  async list(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { page, limit } = req.query as unknown as PaginationQuery;
    const result = await workspaceService.listUserWorkspaces(userId, page, limit);
    sendSuccess(res, result);
  },

  async getById(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { workspaceId } = req.params as WorkspaceIdParam;
    const workspace = await workspaceService.getWorkspaceDetails(workspaceId, userId);
    sendSuccess(res, { workspace });
  },

  async update(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { workspaceId } = req.params as WorkspaceIdParam;
    const body = req.body as UpdateWorkspaceBody;
    const workspace = await workspaceService.updateWorkspace(workspaceId, userId, body);
    sendSuccess(res, { workspace }, 200, 'Workspace updated successfully');
  },

  async remove(req: Request, res: Response): Promise<void> {
    const userId = getAuthenticatedUserId(req);
    const { workspaceId } = req.params as WorkspaceIdParam;
    const deleted = await workspaceService.deleteWorkspace(workspaceId, userId);
    sendSuccess(res, { deleted }, 200, 'Workspace deleted successfully');
  },
};

