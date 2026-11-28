import { WorkspaceRole } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createMockPrisma } from './mock-prisma.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-at-least-32-characters-long';
process.env.COOKIE_NAME = 'pmt_auth_token';

const mockDb = createMockPrisma();

vi.mock('../config/prisma.js', () => ({
  prisma: mockDb.prisma,
  connectDatabase: vi.fn(),
  disconnectDatabase: vi.fn(),
}));

const { createApp } = await import('../app.js');

describe('Workspaces & Boards APIs', () => {
  const app = createApp();

  async function registerAndAgent(name: string, email: string) {
    const agent = request.agent(app);
    const res = await agent.post('/api/v1/auth/register').send({
      name,
      email,
      password: 'Password123',
    });
    return { agent, user: res.body.data.user as { id: string; email: string } };
  }

  beforeEach(() => {
    mockDb.reset();
  });

  it('creates, fetches, updates, and deletes a workspace while enforcing ownership', async () => {
    const { agent: ownerAgent } = await registerAndAgent('Owner', 'owner@example.com');
    const { agent: otherAgent, user: otherUser } = await registerAndAgent(
      'Other',
      'other@example.com'
    );

    // Create workspace
    const createRes = await ownerAgent.post('/api/v1/workspaces').send({
      name: 'Engineering Core',
      description: 'Core platform projects',
    });
    expect(createRes.status).toBe(201);
    const workspaceId = createRes.body.data.workspace.id as string;
    expect(createRes.body.data.workspace.name).toBe('Engineering Core');

    // Fetch workspace as owner
    const fetchRes = await ownerAgent.get(`/api/v1/workspaces/${workspaceId}`);
    expect(fetchRes.status).toBe(200);
    expect(fetchRes.body.data.workspace.currentUserRole).toBe('OWNER');

    // Unauthorized user cannot fetch, update, or delete
    const unauthFetch = await otherAgent.get(`/api/v1/workspaces/${workspaceId}`);
    expect(unauthFetch.status).toBe(403);

    // Add otherUser as VIEWER directly in mock store -> still cannot update or delete
    await mockDb.prisma.workspaceMember.create({
      data: { workspaceId, userId: otherUser.id, role: WorkspaceRole.VIEWER },
    });
    const viewerUpdate = await otherAgent
      .patch(`/api/v1/workspaces/${workspaceId}`)
      .send({ name: 'Hacked Name' });
    expect(viewerUpdate.status).toBe(403);

    // Owner updates workspace
    const updateRes = await ownerAgent
      .patch(`/api/v1/workspaces/${workspaceId}`)
      .send({ name: 'Engineering Platform', description: 'Updated scope' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.workspace.name).toBe('Engineering Platform');

    // Non-owner cannot delete
    const viewerDelete = await otherAgent.delete(`/api/v1/workspaces/${workspaceId}`);
    expect(viewerDelete.status).toBe(403);

    // Owner deletes workspace
    const deleteRes = await ownerAgent.delete(`/api/v1/workspaces/${workspaceId}`);
    expect(deleteRes.status).toBe(200);

    const afterDelete = await ownerAgent.get(`/api/v1/workspaces/${workspaceId}`);
    expect(afterDelete.status).toBe(404);
  });

  it('creates, updates, stars/unstars, and deletes a board with access control', async () => {
    const { agent: ownerAgent } = await registerAndAgent('Owner', 'owner@example.com');
    const { agent: outsiderAgent } = await registerAndAgent('Outsider', 'outsider@example.com');
    const { agent: viewerAgent, user: viewerUser } = await registerAndAgent(
      'Viewer',
      'viewer@example.com'
    );

    const wsRes = await ownerAgent.post('/api/v1/workspaces').send({ name: 'Product' });
    const workspaceId = wsRes.body.data.workspace.id as string;

    await mockDb.prisma.workspaceMember.create({
      data: { workspaceId, userId: viewerUser.id, role: WorkspaceRole.VIEWER },
    });

    // Create board
    const createBoardRes = await ownerAgent
      .post(`/api/v1/workspaces/${workspaceId}/boards`)
      .send({
        title: 'Launch Roadmap',
        description: 'Q4 milestones',
        background: 'sky',
      });
    expect(createBoardRes.status).toBe(201);
    const boardId = createBoardRes.body.data.board.id as string;

    // Outsider denied access
    const outsiderGet = await outsiderAgent.get(`/api/v1/boards/${boardId}`);
    expect(outsiderGet.status).toBe(403);

    // Viewer cannot update or delete board
    const viewerUpdate = await viewerAgent
      .patch(`/api/v1/boards/${boardId}`)
      .send({ title: 'Renamed' });
    expect(viewerUpdate.status).toBe(403);

    // Owner updates board
    const updateRes = await ownerAgent.patch(`/api/v1/boards/${boardId}`).send({
      title: 'Launch Roadmap 2026',
      background: 'emerald',
    });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.board.title).toBe('Launch Roadmap 2026');
    expect(updateRes.body.data.board.background).toBe('emerald');

    // Star and unstar board
    const starRes = await ownerAgent
      .patch(`/api/v1/boards/${boardId}/star`)
      .send({ starred: true });
    expect(starRes.status).toBe(200);
    expect(starRes.body.data.isStarred).toBe(true);

    const unstarRes = await ownerAgent
      .patch(`/api/v1/boards/${boardId}/star`)
      .send({ starred: false });
    expect(unstarRes.status).toBe(200);
    expect(unstarRes.body.data.isStarred).toBe(false);

    // Delete board
    const deleteRes = await ownerAgent.delete(`/api/v1/boards/${boardId}`);
    expect(deleteRes.status).toBe(200);

    const getDeleted = await ownerAgent.get(`/api/v1/boards/${boardId}`);
    expect(getDeleted.status).toBe(404);
  });
});

