import { WorkspaceRole } from '@prisma/client';
import { AppError } from '../../utils/app-error.js';
import { generateUniqueSlug } from '../../utils/slug.js';
import type {
  CreateWorkspaceBody,
  UpdateWorkspaceBody,
} from '../../validators/workspace.validator.js';
import { permissionsService } from '../permissions/permissions.service.js';
import { accessService } from '../shared/access.service.js';
import { workspaceRepository } from './workspace.repository.js';

export const workspaceService = {
  async createWorkspace(userId: string, input: CreateWorkspaceBody) {
    const slug = await generateUniqueSlug(input.name, (candidate) =>
      workspaceRepository.slugExists(candidate)
    );

    const workspace = await workspaceRepository.createWithOwner({
      name: input.name,
      slug,
      description: input.description ?? null,
      ownerId: userId,
    });

    return {
      id: workspace.id,
      name: workspace.name,
      slug: workspace.slug,
      description: workspace.description,
      ownerId: workspace.ownerId,
      owner: workspace.owner,
      currentUserRole: WorkspaceRole.OWNER,
      memberCount: workspace._count.members,
      boardCount: workspace._count.boards,
      createdAt: workspace.createdAt,
      updatedAt: workspace.updatedAt,
    };
  },

  async listUserWorkspaces(userId: string, page: number, limit: number) {
    const { items, total } = await workspaceRepository.findManyForUser(userId, page, limit);

    return {
      workspaces: items.map((workspace) => ({
        id: workspace.id,
        name: workspace.name,
        slug: workspace.slug,
        description: workspace.description,
        ownerId: workspace.ownerId,
        owner: workspace.owner,
        currentUserRole: workspace.members[0]?.role ?? WorkspaceRole.MEMBER,
        memberCount: workspace._count.members,
        boardCount: workspace._count.boards,
        createdAt: workspace.createdAt,
        updatedAt: workspace.updatedAt,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },

  async getWorkspaceDetails(workspaceId: string, userId: string) {
    const { membership, effectiveRole } = await accessService.requireWorkspaceAction(
      workspaceId,
      userId,
      'WORKSPACE_VIEW'
    );

    const workspace = await workspaceRepository.findDetailsById(workspaceId, userId);
    if (!workspace) {
      throw AppError.notFound('Workspace not found', 'WORKSPACE_NOT_FOUND');
    }

    return {
      id: workspace.id,
      name: workspace.name,
      slug: workspace.slug,
      description: workspace.description,
      ownerId: workspace.ownerId,
      owner: workspace.owner,
      currentUserRole: membership.role,
      permissions: permissionsService.getWorkspacePermissionFlags(effectiveRole),
      createdAt: workspace.createdAt,
      updatedAt: workspace.updatedAt,
      members: workspace.members.map((member) => ({
        id: member.id,
        role: member.role,
        joinedAt: member.joinedAt,
        user: member.user,
      })),
      boards: workspace.boards.map((board) => ({
        id: board.id,
        workspaceId: board.workspaceId,
        title: board.title,
        description: board.description,
        background: board.background,
        visibility: board.visibility,
        position: board.position,
        createdBy: board.createdBy,
        isStarred: board.stars.length > 0,
        listCount: board._count.lists,
        createdAt: board.createdAt,
        updatedAt: board.updatedAt,
      })),
    };
  },

  async updateWorkspace(
    workspaceId: string,
    userId: string,
    input: UpdateWorkspaceBody
  ) {
    const { membership } = await accessService.requireWorkspaceAction(
      workspaceId,
      userId,
      'WORKSPACE_MANAGE'
    );

    const updated = await workspaceRepository.updateById(workspaceId, userId, {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
    });

    return {
      id: updated.id,
      name: updated.name,
      slug: updated.slug,
      description: updated.description,
      ownerId: updated.ownerId,
      owner: updated.owner,
      currentUserRole: membership.role,
      memberCount: updated._count.members,
      boardCount: updated._count.boards,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    };
  },

  async deleteWorkspace(workspaceId: string, userId: string) {
    await accessService.requireWorkspaceAction(workspaceId, userId, 'WORKSPACE_DELETE');

    return workspaceRepository.deleteById(workspaceId);
  },
};

