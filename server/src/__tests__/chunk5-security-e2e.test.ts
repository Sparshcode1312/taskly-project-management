import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createMockPrisma } from './mock-prisma.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-at-least-32-characters-long';
process.env.COOKIE_NAME = 'pmt_auth_token';
process.env.CLIENT_URL = 'http://localhost:5173';

const mockDb = createMockPrisma();

vi.mock('../config/prisma.js', () => ({
  prisma: mockDb.prisma,
  connectDatabase: vi.fn(),
  disconnectDatabase: vi.fn(),
}));

const { createApp } = await import('../app.js');

describe('Chunk 5: CSRF Protection & Complete 10-Step Workflow Integration', () => {
  const app = createApp();

  beforeEach(() => {
    mockDb.reset();
  });

  it('enforces CSRF protection on cookie-authenticated mutating requests while allowing valid frontend requests', async () => {
    const agent = request.agent(app);

    await agent.post('/api/v1/auth/register').send({
      name: 'Security Tester',
      email: 'sec@example.com',
      password: 'Password123',
    });

    // Reject untrusted Origin
    const badOrigin = await agent
      .post('/api/v1/workspaces')
      .set('Origin', 'https://evil.example')
      .send({ name: 'Evil Workspace' });
    expect(badOrigin.status).toBe(403);
    expect(badOrigin.body.error.code).toBe('CSRF_ORIGIN_MISMATCH');

    // Reject cross-site Fetch Metadata
    const crossSite = await agent
      .post('/api/v1/workspaces')
      .set('Sec-Fetch-Site', 'cross-site')
      .send({ name: 'Cross Site Workspace' });
    expect(crossSite.status).toBe(403);
    expect(crossSite.body.error.code).toBe('CSRF_CROSS_SITE_BLOCKED');

    // Reject form-urlencoded CSRF without X-Requested-With
    const formCsrf = await agent
      .post('/api/v1/workspaces')
      .set('Content-Type', 'application/x-www-form-urlencoded')
      .send('name=FormWorkspace');
    expect(formCsrf.status).toBe(403);
    expect(formCsrf.body.error.code).toBe('CSRF_HEADER_REQUIRED');

    // Allow legitimate frontend origin with X-Requested-With
    const valid = await agent
      .post('/api/v1/workspaces')
      .set('Origin', 'http://localhost:5173')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ name: 'Legitimate Workspace' });
    expect(valid.status).toBe(201);
  });

  it('executes the complete 10-step user journey from registration to ownership transfer', async () => {
    // 1. Register and log in primary owner + collaborator + viewer
    const ownerAgent = request.agent(app);
    await ownerAgent.post('/api/v1/auth/register').send({
      name: 'Alice Owner',
      email: 'alice@example.com',
      password: 'Password123',
    });
    await ownerAgent.post('/api/v1/auth/logout');
    const loginRes = await ownerAgent.post('/api/v1/auth/login').send({
      email: 'alice@example.com',
      password: 'Password123',
    });
    expect(loginRes.status).toBe(200);

    const memberAgent = request.agent(app);
    const memberReg = await memberAgent.post('/api/v1/auth/register').send({
      name: 'Bob Member',
      email: 'bob@example.com',
      password: 'Password123',
    });
    const memberUserId = memberReg.body.data.user.id as string;

    const viewerAgent = request.agent(app);
    await viewerAgent.post('/api/v1/auth/register').send({
      name: 'Carol Viewer',
      email: 'carol@example.com',
      password: 'Password123',
    });

    // 2. Workspace creation
    const wsRes = await ownerAgent.post('/api/v1/workspaces').send({
      name: 'Internship Product',
      description: 'End-to-end delivery workspace',
    });
    expect(wsRes.status).toBe(201);
    const workspaceId = wsRes.body.data.workspace.id as string;

    // 3. Board creation
    const boardRes = await ownerAgent
      .post(`/api/v1/workspaces/${workspaceId}/boards`)
      .send({ title: 'Sprint Roadmap', background: 'sky' });
    expect(boardRes.status).toBe(201);
    const boardId = boardRes.body.data.board.id as string;

    // 4. List creation
    const todoList = await ownerAgent
      .post(`/api/v1/boards/${boardId}/lists`)
      .send({ title: 'To Do' });
    const progressList = await ownerAgent
      .post(`/api/v1/boards/${boardId}/lists`)
      .send({ title: 'In Progress' });
    expect(todoList.status).toBe(201);
    expect(progressList.status).toBe(201);
    const todoListId = todoList.body.data.list.id as string;
    const progressListId = progressList.body.data.list.id as string;

    // 5. Card creation & label assignment
    const cardRes = await ownerAgent.post(`/api/v1/lists/${todoListId}/cards`).send({
      title: 'Ship production release',
      description: 'Verify RBAC and migrations',
      priority: 'HIGH',
      dueDate: '2026-12-20T12:00:00.000Z',
    });
    expect(cardRes.status).toBe(201);
    const cardId = cardRes.body.data.card.id as string;

    // 6. Card movement
    const moveRes = await ownerAgent
      .patch(`/api/v1/cards/${cardId}/move`)
      .send({ targetListId: progressListId, position: 0 });
    expect(moveRes.status).toBe(200);
    expect(moveRes.body.data.card.listId).toBe(progressListId);

    // 7. Comment creation
    const commentRes = await ownerAgent
      .post(`/api/v1/cards/${cardId}/comments`)
      .send({ content: 'Ready for QA review' });
    expect(commentRes.status).toBe(201);

    // 8. Member invitation & acceptance
    const memberInv = await ownerAgent
      .post(`/api/v1/workspaces/${workspaceId}/invitations`)
      .send({ email: 'bob@example.com', role: 'MEMBER' });
    expect(memberInv.status).toBe(201);
    const memberToken = new URL(
      memberInv.body.data.invitation.devInviteUrl as string
    ).searchParams.get('token')!;
    expect(
      (await memberAgent.post('/api/v1/invitations/accept').send({ token: memberToken })).status
    ).toBe(200);

    // 9. Viewer invitation, acceptance & read-only enforcement
    const viewerInv = await ownerAgent
      .post(`/api/v1/workspaces/${workspaceId}/invitations`)
      .send({ email: 'carol@example.com', role: 'VIEWER' });
    const viewerToken = new URL(
      viewerInv.body.data.invitation.devInviteUrl as string
    ).searchParams.get('token')!;
    expect(
      (await viewerAgent.post('/api/v1/invitations/accept').send({ token: viewerToken })).status
    ).toBe(200);

    expect((await viewerAgent.get(`/api/v1/boards/${boardId}`)).status).toBe(200);
    expect(
      (await viewerAgent.post(`/api/v1/lists/${todoListId}/cards`).send({ title: 'Blocked' }))
        .status
    ).toBe(403);
    expect(
      (await viewerAgent.post(`/api/v1/cards/${cardId}/comments`).send({ content: 'Blocked' }))
        .status
    ).toBe(403);

    // 10. Ownership transfer
    const transferRes = await ownerAgent
      .post(`/api/v1/workspaces/${workspaceId}/transfer-ownership`)
      .send({ newOwnerUserId: memberUserId });
    expect(transferRes.status).toBe(200);
    expect(transferRes.body.data.workspace.ownerId).toBe(memberUserId);

    // Verify activity log captured key workflow actions
    const activityRes = await memberAgent.get(`/api/v1/boards/${boardId}/activity`);
    expect(activityRes.status).toBe(200);
    expect(activityRes.body.data.activities.length).toBeGreaterThanOrEqual(4);
  });
});

