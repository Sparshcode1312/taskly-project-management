import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { AppError } from '../../utils/app-error.js';
import { accessService } from '../shared/access.service.js';
import type { PermissionAction } from './permissions.types.js';

function getUserIdOrThrow(req: Request): string {
  if (!req.user) {
    throw AppError.unauthorized('Authentication required');
  }
  return req.user.id;
}

function getParamString(value: string | string[] | undefined): string | undefined {
  return typeof value === 'string' ? value : value?.[0];
}

export function authorizeWorkspace(action: PermissionAction): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getUserIdOrThrow(req);
      const workspaceId = getParamString(req.params.workspaceId);
      if (!workspaceId) {
        next(AppError.badRequest('Workspace ID is required'));
        return;
      }

      await accessService.requireWorkspaceAction(workspaceId, userId, action);
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function authorizeBoard(action: PermissionAction): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getUserIdOrThrow(req);
      const boardId = getParamString(req.params.boardId);
      if (!boardId) {
        next(AppError.badRequest('Board ID is required'));
        return;
      }

      await accessService.requireBoardAction(boardId, userId, action);
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function authorizeList(action: PermissionAction): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getUserIdOrThrow(req);
      const listId = getParamString(req.params.listId);
      if (!listId) {
        next(AppError.badRequest('List ID is required'));
        return;
      }

      await accessService.requireListAction(listId, userId, action);
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function authorizeCard(
  action: PermissionAction,
  options?: { allowArchived?: boolean }
): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getUserIdOrThrow(req);
      const cardId = getParamString(req.params.cardId);
      if (!cardId) {
        next(AppError.badRequest('Card ID is required'));
        return;
      }

      await accessService.requireCardAction(cardId, userId, action, options);
      next();
    } catch (error) {
      next(error);
    }
  };
}
