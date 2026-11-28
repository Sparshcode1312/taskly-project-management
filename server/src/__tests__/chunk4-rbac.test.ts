import { BoardRole, WorkspaceRole } from '@prisma/client';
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

describe('Chunk 4: RBAC, Invitations, Member Management & Ownership Transfer', () => {
  const app = createApp();

  async function registerUser(name: string, email: string) {
    const agent = request.agent(app);
    const res = await agent.post('/api/v1/auth/register').send({
      name,
      email,
      password: 'Password123',
    });
    return {
      agent,
      user: res.body.data.user as { id: string; name: string; email: string },
    };
  }

  async function setupWorkspaceWithRoles() {
    const owner = await registerUser('Owner User', 'owner@example.com');
    const member = await registerUser('Member User', 'member@example.com');
    const viewer = await registerUser('Viewer User', 'viewer@example.com');
    const outsider = await registerUser('Outsider User', 'outsider@example.com');

    const wsRes = await owner.agent.post('/api/v1/workspaces').send({ name: 'Security Core' });
    const workspaceId = wsRes.body.data.workspace.id as string;

    await mockDb.prisma.workspaceMember.create({
      data: { workspaceId, userId: member.user.id, role: WorkspaceRole.MEMBER },
    });
    await mockDb.prisma.workspaceMember.create({
      data: { workspaceId, userId: viewer.user.id, role: WorkspaceRole.VIEWER },
    });

    return { owner, member, viewer, outsider, workspaceId };
  }

  beforeEach(() => {
    mockDb.reset();
  });

  it('enforces OWNER, MEMBER, and VIEWER permissions across workspaces, boards, lists, cards, and comments', async () => {
    const { owner, member, viewer, outsider, workspaceId } = await setupWorkspaceWithRoles();

    // Workspace checks
    expect(
      (await member.agent.patch(`/api/v1/workspaces/${workspaceId}`).send({ name: 'X' })).status
    ).toBe(403);
    expect((await member.agent.delete(`/api/v1/workspaces/${workspaceId}`)).status).toBe(403);
    expect(
      (await viewer.agent.patch(`/api/v1/workspaces/${workspaceId}`).send({ name: 'X' })).status
    ).toBe(403);
    expect((await outsider.agent.get(`/api/v1/workspaces/${workspaceId}`)).status).toBe(403);
    expect(
      (await owner.agent.patch(`/api/v1/workspaces/${workspaceId}`).send({ name: 'Sec Ops' })).status
    ).toBe(200);

    // Boards: Member can create, Viewer cannot create/edit, Member cannot delete board
    const viewerBoardCreate = await viewer.agent
      .post(`/api/v1/workspaces/${workspaceId}/boards`)
      .send({ title: 'Viewer Board' });
    expect(viewerBoardCreate.status).toBe(403);

    const memberBoardRes = await member.agent
      .post(`/api/v1/workspaces/${workspaceId}/boards`)
      .send({ title: 'Member Board' });
    expect(memberBoardRes.status).toBe(201);
    const boardId = memberBoardRes.body.data.board.id as string;

    // Even if a BoardMember row gives EDITOR to a workspace VIEWER, workspace VIEWER cap must hold
    await mockDb.prisma.boardMember.create({
      data: { boardId, userId: viewer.user.id, role: BoardRole.EDITOR },
    });
    expect(
      (await viewer.agent.patch(`/api/v1/boards/${boardId}`).send({ title: 'Escalated' })).status
    ).toBe(403);

    // Member cannot delete board (OWNER only)
    expect((await member.agent.delete(`/api/v1/boards/${boardId}`)).status).toBe(403);

    // Lists: Member can create/rename, Viewer cannot
    expect(
      (await viewer.agent.post(`/api/v1/boards/${boardId}/lists`).send({ title: 'Blocked' })).status
    ).toBe(403);
    const list1Res = await member.agent
      .post(`/api/v1/boards/${boardId}/lists`)
      .send({ title: 'To Do' });
    expect(list1Res.status).toBe(201);
    const list1Id = list1Res.body.data.list.id as string;

    const list2Res = await owner.agent
      .post(`/api/v1/boards/${boardId}/lists`)
      .send({ title: 'Done' });
    const list2Id = list2Res.body.data.list.id as string;

    // Cards: Member creates/updates/moves, cannot delete; Viewer reads only
    expect(
      (await viewer.agent.post(`/api/v1/lists/${list1Id}/cards`).send({ title: 'Blocked' })).status
    ).toBe(403);

    const cardRes = await member.agent
      .post(`/api/v1/lists/${list1Id}/cards`)
      .send({ title: 'Audit RBAC' });
    expect(cardRes.status).toBe(201);
    const cardId = cardRes.body.data.card.id as string;

    expect((await viewer.agent.get(`/api/v1/cards/${cardId}`)).status).toBe(200);
    expect(
      (await viewer.agent.patch(`/api/v1/cards/${cardId}`).send({ title: 'Edited' })).status
    ).toBe(403);
    expect(
      (
        await viewer.agent
          .patch(`/api/v1/cards/${cardId}/move`)
          .send({ targetListId: list2Id, position: 0 })
      ).status
    ).toBe(403);

    // Member updates and moves card, but cannot delete card
    expect(
      (
        await member.agent
          .patch(`/api/v1/cards/${cardId}/move`)
          .send({ targetListId: list2Id, position: 0 })
      ).status
    ).toBe(200);
    expect((await member.agent.delete(`/api/v1/cards/${cardId}`)).status).toBe(403);

    // Comments: Viewer cannot comment; Member can comment
    expect(
      (await viewer.agent.post(`/api/v1/cards/${cardId}/comments`).send({ content: 'Hi' })).status
    ).toBe(403);
    const commentRes = await member.agent
      .post(`/api/v1/cards/${cardId}/comments`)
      .send({ content: 'Member note' });
    expect(commentRes.status).toBe(201);
    const commentId = commentRes.body.data.comment.id as string;
    expect(
      (await owner.agent.patch(`/api/v1/comments/${commentId}`).send({ content: 'Hijack' })).status
    ).toBe(403);

    // Owner deletes card and board
    expect((await owner.agent.delete(`/api/v1/cards/${cardId}`)).status).toBe(200);
    expect((await owner.agent.delete(`/api/v1/boards/${boardId}`)).status).toBe(200);
  });

  it('handles invitations end-to-end and rejects expired, reused, and mismatched-email tokens', async () => {
    const { owner, member, viewer, workspaceId } = await setupWorkspaceWithRoles();
    const invitee = await registerUser('Invitee', 'invitee@example.com');
    const wrongUser = await registerUser('Wrong User', 'wrong@example.com');

    // Non-owners cannot invite
    expect(
      (
        await member.agent
          .post(`/api/v1/workspaces/${workspaceId}/invitations`)
          .send({ email: 'new@example.com', role: 'MEMBER' })
      ).status
    ).toBe(403);
    expect(
      (
        await viewer.agent
          .post(`/api/v1/workspaces/${workspaceId}/invitations`)
          .send({ email: 'new@example.com', role: 'VIEWER' })
      ).status
    ).toBe(403);

    // Owner sends invitation -> devInviteUrl returned in test mode
    const invRes = await owner.agent
      .post(`/api/v1/workspaces/${workspaceId}/invitations`)
      .send({ email: 'invitee@example.com', role: 'MEMBER' });
    expect(invRes.status).toBe(201);
    const devUrl = invRes.body.data.invitation.devInviteUrl as string;
    const token = new URL(devUrl).searchParams.get('token')!;

    // Duplicate active invitation rejected
    const dupInv = await owner.agent
      .post(`/api/v1/workspaces/${workspaceId}/invitations`)
      .send({ email: 'invitee@example.com', role: 'VIEWER' });
    expect(dupInv.status).toBe(409);

    // Wrong email cannot accept
    const wrongAccept = await wrongUser.agent
      .post('/api/v1/invitations/accept')
      .send({ token });
    expect(wrongAccept.status).toBe(403);

    // Invitee accepts valid invitation
    const acceptRes = await invitee.agent
      .post('/api/v1/invitations/accept')
      .send({ token });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.workspaceId).toBe(workspaceId);

    // Reusing token is rejected
    const reuseRes = await invitee.agent
      .post('/api/v1/invitations/accept')
      .send({ token });
    expect(reuseRes.status).toBe(409);

    // Expired invitation rejected
    const expInvRes = await owner.agent
      .post(`/api/v1/workspaces/${workspaceId}/invitations`)
      .send({ email: 'wrong@example.com', role: 'VIEWER' });
    const expId = expInvRes.body.data.invitation.id as string;
    const expToken = new URL(expInvRes.body.data.invitation.devInviteUrl as string).searchParams.get(
      'token'
    )!;
    const storedInv = mockDb.store.invitations.find((i) => i.id === expId)!;
    storedInv.expiresAt = new Date(Date.now() - 60_000);

    const expiredAccept = await wrongUser.agent
      .post('/api/v1/invitations/accept')
      .send({ token: expToken });
    expect(expiredAccept.status).toBe(400);
  });

  it('enforces member role management, last-owner protection, and atomic ownership transfer', async () => {
    const { owner, member, viewer, outsider, workspaceId } = await setupWorkspaceWithRoles();

    const membersRes = await owner.agent.get(`/api/v1/workspaces/${workspaceId}/members`);
    expect(membersRes.status).toBe(200);
    const membersList = membersRes.body.data.members as Array<{
      id: string;
      userId: string;
      role: string;
    }>;

    const ownerMembership = membersList.find((m) => m.userId === owner.user.id)!;
    const viewerMembership = membersList.find((m) => m.userId === viewer.user.id)!;

    // Non-owner cannot change roles or remove members
    expect(
      (
        await member.agent
          .patch(`/api/v1/workspaces/${workspaceId}/members/${viewerMembership.id}/role`)
          .send({ role: 'MEMBER' })
      ).status
    ).toBe(403);

    // Cannot pass OWNER to role-change endpoint (Zod rejects)
    expect(
      (
        await owner.agent
          .patch(`/api/v1/workspaces/${workspaceId}/members/${viewerMembership.id}/role`)
          .send({ role: 'OWNER' })
      ).status
    ).toBe(400);

    // Last-owner protection: cannot change owner's role or remove owner
    expect(
      (
        await owner.agent
          .patch(`/api/v1/workspaces/${workspaceId}/members/${ownerMembership.id}/role`)
          .send({ role: 'MEMBER' })
      ).status
    ).toBe(400);
    expect(
      (await owner.agent.delete(`/api/v1/workspaces/${workspaceId}/members/${ownerMembership.id}`))
        .status
    ).toBe(400);

    // Owner promotes viewer -> MEMBER
    const promoteRes = await owner.agent
      .patch(`/api/v1/workspaces/${workspaceId}/members/${viewerMembership.id}/role`)
      .send({ role: 'MEMBER' });
    expect(promoteRes.status).toBe(200);
    expect(promoteRes.body.data.member.role).toBe('MEMBER');

    // Non-owner cannot transfer ownership
    expect(
      (
        await member.agent
          .post(`/api/v1/workspaces/${workspaceId}/transfer-ownership`)
          .send({ newOwnerUserId: viewer.user.id })
      ).status
    ).toBe(403);

    // Cannot transfer to non-member outsider
    expect(
      (
        await owner.agent
          .post(`/api/v1/workspaces/${workspaceId}/transfer-ownership`)
          .send({ newOwnerUserId: outsider.user.id })
      ).status
    ).toBe(400);

    // Valid ownership transfer: owner -> member
    const transferRes = await owner.agent
      .post(`/api/v1/workspaces/${workspaceId}/transfer-ownership`)
      .send({ newOwnerUserId: member.user.id });
    expect(transferRes.status).toBe(200);
    expect(transferRes.body.data.workspace.ownerId).toBe(member.user.id);

    // Previous owner is now MEMBER and can no longer delete workspace; new owner can
    expect((await owner.agent.delete(`/api/v1/workspaces/${workspaceId}`)).status).toBe(403);
    expect((await member.agent.delete(`/api/v1/workspaces/${workspaceId}`)).status).toBe(200);
  });
});

