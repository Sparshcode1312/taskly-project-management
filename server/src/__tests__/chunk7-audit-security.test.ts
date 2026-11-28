import jwt from 'jsonwebtoken';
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

describe('Chunk 7 Audit: Profile Management, Token Security, Card Assignment & Private Board Ownership', () => {
  const app = createApp();
  const originHeader = 'http://localhost:5173';

  beforeEach(() => {
    mockDb.reset();
  });

  it('supports authenticated profile updates, safe avatar validation, password change, and rejects expired/invalid tokens', async () => {
    const agent = request.agent(app);
    const reg = await agent
      .post('/api/v1/auth/register')
      .set('Origin', originHeader)
      .send({
        name: 'Audit User',
        email: 'audit.user@example.com',
        password: 'Password123',
      });

    expect(reg.status).toBe(201);
    expect(reg.body.data.user.passwordHash).toBeUndefined();
    const userId = reg.body.data.user.id as string;

    // Update profile name and valid avatar URL
    const profileRes = await agent
      .patch('/api/v1/auth/me')
      .set('Origin', originHeader)
      .send({ name: 'Audit User Updated', avatarUrl: 'https://example.com/avatar.png' });
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.data.user.name).toBe('Audit User Updated');
    expect(profileRes.body.data.user.avatarUrl).toBe('https://example.com/avatar.png');

    // Reject javascript: XSS avatar URL
    const xssAvatarRes = await agent
      .patch('/api/v1/auth/me')
      .set('Origin', originHeader)
      .send({ avatarUrl: 'javascript:alert(1)' });
    expect(xssAvatarRes.status).toBe(400);

    // Reject password change with wrong current password
    const wrongPassRes = await agent
      .patch('/api/v1/auth/password')
      .set('Origin', originHeader)
      .send({ currentPassword: 'WrongPassword1', newPassword: 'NewPassword123' });
    expect(wrongPassRes.status).toBe(401);

    // Change password validly, logout, and verify login requires new password
    const passRes = await agent
      .patch('/api/v1/auth/password')
      .set('Origin', originHeader)
      .send({ currentPassword: 'Password123', newPassword: 'NewPassword123' });
    expect(passRes.status).toBe(200);

    await agent.post('/api/v1/auth/logout').set('Origin', originHeader);

    const oldLoginRes = await request(app)
      .post('/api/v1/auth/login')
      .set('Origin', originHeader)
      .send({ email: 'audit.user@example.com', password: 'Password123' });
    expect(oldLoginRes.status).toBe(401);

    const newLoginRes = await request(app)
      .post('/api/v1/auth/login')
      .set('Origin', originHeader)
      .send({ email: 'audit.user@example.com', password: 'NewPassword123' });
    expect(newLoginRes.status).toBe(200);

    // Expired JWT token rejected cleanly with 401 TOKEN_EXPIRED
    const expiredToken = jwt.sign(
      { sub: userId, email: 'audit.user@example.com' },
      process.env.JWT_SECRET!,
      { expiresIn: -10 }
    );
    const expiredRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', `${process.env.COOKIE_NAME}=${expiredToken}`);
    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body.error.code).toBe('TOKEN_EXPIRED');

    // Tampered JWT token rejected cleanly with 401 INVALID_TOKEN
    const invalidRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', `${process.env.COOKIE_NAME}=not.a.valid.jwt`);
    expect(invalidRes.status).toBe(401);
    expect(invalidRes.body.error.code).toBe('INVALID_TOKEN');
  });

  it('validates card assignee against workspace/board membership, clears assignee on member removal, and preserves private board visibility for transferred owner', async () => {
    const ownerAgent = request.agent(app);
    const ownerReg = await ownerAgent
      .post('/api/v1/auth/register')
      .set('Origin', originHeader)
      .send({ name: 'Owner User', email: 'owner.assign@example.com', password: 'Password123' });
    const ownerId = ownerReg.body.data.user.id as string;

    const memberAgent = request.agent(app);
    const memberReg = await memberAgent
      .post('/api/v1/auth/register')
      .set('Origin', originHeader)
      .send({ name: 'Member User', email: 'member.assign@example.com', password: 'Password123' });
    const memberId = memberReg.body.data.user.id as string;

    const outsiderAgent = request.agent(app);
    const outsiderReg = await outsiderAgent
      .post('/api/v1/auth/register')
      .set('Origin', originHeader)
      .send({ name: 'Outsider User', email: 'outsider.assign@example.com', password: 'Password123' });
    const outsiderId = outsiderReg.body.data.user.id as string;

    const wsRes = await ownerAgent
      .post('/api/v1/workspaces')
      .set('Origin', originHeader)
      .send({ name: 'Audit Engineering' });
    const workspaceId = wsRes.body.data.workspace.id as string;

    // Invite & accept member
    const inviteRes = await ownerAgent
      .post(`/api/v1/workspaces/${workspaceId}/invitations`)
      .set('Origin', originHeader)
      .send({ email: 'member.assign@example.com', role: 'MEMBER' });
    const token = new URL(inviteRes.body.data.invitation.devInviteUrl).searchParams.get('token')!;
    await memberAgent
      .post('/api/v1/invitations/accept')
      .set('Origin', originHeader)
      .send({ token });

    // Create workspace board & list
    const boardRes = await ownerAgent
      .post(`/api/v1/workspaces/${workspaceId}/boards`)
      .set('Origin', originHeader)
      .send({ title: 'Assignment Board', visibility: 'WORKSPACE' });
    const boardId = boardRes.body.data.board.id as string;

    const listRes = await ownerAgent
      .post(`/api/v1/boards/${boardId}/lists`)
      .set('Origin', originHeader)
      .send({ title: 'To Do' });
    const listId = listRes.body.data.list.id as string;

    // Assign card to valid workspace member
    const cardRes = await ownerAgent
      .post(`/api/v1/lists/${listId}/cards`)
      .set('Origin', originHeader)
      .send({ title: 'Verify RBAC', assigneeId: memberId });
    expect(cardRes.status).toBe(201);
    expect(cardRes.body.data.card.assignee.id).toBe(memberId);
    const cardId = cardRes.body.data.card.id as string;

    // Reject assigning card to user outside workspace
    const badAssignRes = await ownerAgent
      .patch(`/api/v1/cards/${cardId}`)
      .set('Origin', originHeader)
      .send({ assigneeId: outsiderId });
    expect(badAssignRes.status).toBe(400);
    expect(badAssignRes.body.error.code).toBe('INVALID_ASSIGNEE');

    // Create private board as owner, then transfer ownership to member
    const privateBoardRes = await ownerAgent
      .post(`/api/v1/workspaces/${workspaceId}/boards`)
      .set('Origin', originHeader)
      .send({ title: 'Executive Private', visibility: 'PRIVATE' });
    const privateBoardId = privateBoardRes.body.data.board.id as string;

    const transferRes = await ownerAgent
      .post(`/api/v1/workspaces/${workspaceId}/transfer-ownership`)
      .set('Origin', originHeader)
      .send({ newOwnerUserId: memberId });
    expect(transferRes.status).toBe(200);

    // New workspace owner can access the existing private board directly
    const privateDetail = await memberAgent.get(`/api/v1/boards/${privateBoardId}`);
    expect(privateDetail.status).toBe(200);
    expect(privateDetail.body.data.board.permissions.role).toBe('OWNER');

    // Remove previous owner (now MEMBER) and verify their card assignment is cleared
    const wsAfter = await memberAgent.get(`/api/v1/workspaces/${workspaceId}`);
    const oldOwnerMember = wsAfter.body.data.workspace.members.find(
      (m: { userId?: string; user: { id: string } }) => m.user.id === ownerId
    );
    await memberAgent
      .patch(`/api/v1/cards/${cardId}`)
      .set('Origin', originHeader)
      .send({ assigneeId: ownerId });
    const removeRes = await memberAgent
      .delete(`/api/v1/workspaces/${workspaceId}/members/${oldOwnerMember.id}`)
      .set('Origin', originHeader);
    expect(removeRes.status).toBe(200);

    const cardAfterRemove = await memberAgent.get(`/api/v1/cards/${cardId}`);
    expect(cardAfterRemove.status).toBe(200);
    expect(cardAfterRemove.body.data.card.assignee).toBeNull();
  });
});
