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

describe('Chunk 3: Drag-and-drop ordering, Card Actions, Comments, Labels & Activity', () => {
  const app = createApp();

  async function registerUser(name: string, email: string) {
    const agent = request.agent(app);
    const res = await agent.post('/api/v1/auth/register').send({
      name,
      email,
      password: 'Password123',
    });
    return { agent, user: res.body.data.user as { id: string; name: string } };
  }

  async function createBoardFixture() {
    const owner = await registerUser('Owner', 'owner@example.com');
    const member = await registerUser('Member', 'member@example.com');
    const outsider = await registerUser('Outsider', 'outsider@example.com');

    const wsRes = await owner.agent.post('/api/v1/workspaces').send({ name: 'Platform' });
    const workspaceId = wsRes.body.data.workspace.id as string;

    await mockDb.prisma.workspaceMember.create({
      data: { workspaceId, userId: member.user.id, role: WorkspaceRole.MEMBER },
    });

    const boardRes = await owner.agent
      .post(`/api/v1/workspaces/${workspaceId}/boards`)
      .send({ title: 'Release Board' });
    const boardId = boardRes.body.data.board.id as string;

    const otherBoardRes = await owner.agent
      .post(`/api/v1/workspaces/${workspaceId}/boards`)
      .send({ title: 'Other Board' });
    const otherBoardId = otherBoardRes.body.data.board.id as string;

    const listARes = await owner.agent
      .post(`/api/v1/boards/${boardId}/lists`)
      .send({ title: 'To Do' });
    const listBRes = await owner.agent
      .post(`/api/v1/boards/${boardId}/lists`)
      .send({ title: 'Empty Destination' });
    const otherBoardListRes = await owner.agent
      .post(`/api/v1/boards/${otherBoardId}/lists`)
      .send({ title: 'Foreign List' });

    return {
      owner,
      member,
      outsider,
      workspaceId,
      boardId,
      otherBoardId,
      listAId: listARes.body.data.list.id as string,
      listBId: listBRes.body.data.list.id as string,
      otherBoardListId: otherBoardListRes.body.data.list.id as string,
    };
  }

  beforeEach(() => {
    mockDb.reset();
  });

  it('persists card reordering within a list, moving into empty lists, list reordering, and rejects invalid/unauthorized moves', async () => {
    const { owner, outsider, boardId, listAId, listBId, otherBoardListId } =
      await createBoardFixture();

    const c1 = await owner.agent
      .post(`/api/v1/lists/${listAId}/cards`)
      .send({ title: 'Card 1' });
    const c2 = await owner.agent
      .post(`/api/v1/lists/${listAId}/cards`)
      .send({ title: 'Card 2' });
    const c3 = await owner.agent
      .post(`/api/v1/lists/${listAId}/cards`)
      .send({ title: 'Card 3' });

    const card1Id = c1.body.data.card.id as string;
    const card2Id = c2.body.data.card.id as string;
    const card3Id = c3.body.data.card.id as string;

    // Reorder card 3 to index 0 within same list
    const reorderRes = await owner.agent
      .patch(`/api/v1/cards/${card3Id}/reorder`)
      .send({ position: 0 });
    expect(reorderRes.status).toBe(200);
    expect(reorderRes.body.data.card.position).toBe(0);

    // Move card 2 into empty destination list B
    const moveRes = await owner.agent
      .patch(`/api/v1/cards/${card2Id}/move`)
      .send({ targetListId: listBId, position: 0 });
    expect(moveRes.status).toBe(200);
    expect(moveRes.body.data.card.listId).toBe(listBId);

    // Reorder list B before list A
    const listReorderRes = await owner.agent
      .patch(`/api/v1/lists/${listBId}/reorder`)
      .send({ position: 0 });
    expect(listReorderRes.status).toBe(200);

    // Reject cross-board destination list and non-existent list
    const crossBoardMove = await owner.agent
      .patch(`/api/v1/cards/${card1Id}/move`)
      .send({ targetListId: otherBoardListId, position: 0 });
    expect(crossBoardMove.status).toBe(400);

    const invalidListMove = await owner.agent
      .patch(`/api/v1/cards/${card1Id}/move`)
      .send({ targetListId: 'missing_list', position: 0 });
    expect(invalidListMove.status).toBe(404);

    // Reject unauthorized movement
    const outsiderMove = await outsider.agent
      .patch(`/api/v1/cards/${card1Id}/move`)
      .send({ targetListId: listBId, position: 0 });
    expect(outsiderMove.status).toBe(403);

    // Verify persisted ordering on board GET
    const boardGet = await owner.agent.get(`/api/v1/boards/${boardId}`);
    expect(boardGet.status).toBe(200);
    const lists = boardGet.body.data.board.lists as Array<{
      id: string;
      cards: Array<{ id: string }>;
    }>;
    expect(lists[0].id).toBe(listBId);
    expect(lists[0].cards.map((c) => c.id)).toEqual([card2Id]);
    expect(lists[1].id).toBe(listAId);
    expect(lists[1].cards.map((c) => c.id)).toEqual([card3Id, card1Id]);
  });

  it('handles comments CRUD and prevents editing another user comment', async () => {
    const { owner, member, outsider, listAId } = await createBoardFixture();

    const cardRes = await owner.agent
      .post(`/api/v1/lists/${listAId}/cards`)
      .send({ title: 'Review PR' });
    const cardId = cardRes.body.data.card.id as string;

    // Create comment as member
    const createRes = await member.agent
      .post(`/api/v1/cards/${cardId}/comments`)
      .send({ content: 'Looks good to me' });
    expect(createRes.status).toBe(201);
    const commentId = createRes.body.data.comment.id as string;

    // Reject empty comment
    const emptyRes = await member.agent
      .post(`/api/v1/cards/${cardId}/comments`)
      .send({ content: '   ' });
    expect(emptyRes.status).toBe(400);

    // Another user (even board owner) cannot edit member's comment
    const otherEditRes = await owner.agent
      .patch(`/api/v1/comments/${commentId}`)
      .send({ content: 'Overwritten' });
    expect(otherEditRes.status).toBe(403);

    // Outsider cannot comment
    const outsiderComment = await outsider.agent
      .post(`/api/v1/cards/${cardId}/comments`)
      .send({ content: 'Unauthorized' });
    expect(outsiderComment.status).toBe(403);

    // Member edits own comment
    const editRes = await member.agent
      .patch(`/api/v1/comments/${commentId}`)
      .send({ content: 'Updated review note' });
    expect(editRes.status).toBe(200);
    expect(editRes.body.data.comment.content).toBe('Updated review note');

    // Member deletes own comment
    const deleteRes = await member.agent.delete(`/api/v1/comments/${commentId}`);
    expect(deleteRes.status).toBe(200);
  });

  it('creates/assigns/removes labels, filters board by label, and rejects invalid label assignments', async () => {
    const { owner, outsider, boardId, otherBoardId, listAId } = await createBoardFixture();

    const card1 = await owner.agent
      .post(`/api/v1/lists/${listAId}/cards`)
      .send({ title: 'API Rate Limit' });
    const card2 = await owner.agent
      .post(`/api/v1/lists/${listAId}/cards`)
      .send({ title: 'UI Polish' });

    const card1Id = card1.body.data.card.id as string;
    const card2Id = card2.body.data.card.id as string;

    const labelRes = await owner.agent
      .post(`/api/v1/boards/${boardId}/labels`)
      .send({ name: 'Backend', color: 'blue' });
    expect(labelRes.status).toBe(201);
    const labelId = labelRes.body.data.label.id as string;

    const foreignLabelRes = await owner.agent
      .post(`/api/v1/boards/${otherBoardId}/labels`)
      .send({ name: 'Foreign', color: 'red' });
    const foreignLabelId = foreignLabelRes.body.data.label.id as string;

    // Assign label to card 1
    const assignRes = await owner.agent.post(`/api/v1/cards/${card1Id}/labels/${labelId}`);
    expect(assignRes.status).toBe(201);

    // Reject cross-board label assignment
    const crossAssign = await owner.agent.post(
      `/api/v1/cards/${card1Id}/labels/${foreignLabelId}`
    );
    expect(crossAssign.status).toBe(400);

    // Reject unauthorized label assignment
    const outsiderAssign = await outsider.agent.post(
      `/api/v1/cards/${card2Id}/labels/${labelId}`
    );
    expect(outsiderAssign.status).toBe(403);

    // Filter board by labelId -> returns only card 1
    const filteredBoard = await owner.agent.get(`/api/v1/boards/${boardId}?labelId=${labelId}`);
    expect(filteredBoard.status).toBe(200);
    const filteredCards = filteredBoard.body.data.board.lists[0].cards as Array<{ id: string }>;
    expect(filteredCards.map((c) => c.id)).toEqual([card1Id]);

    // Remove label from card 1
    const removeRes = await owner.agent.delete(`/api/v1/cards/${card1Id}/labels/${labelId}`);
    expect(removeRes.status).toBe(200);
  });

  it('tracks activity logs for card creation, movement, and comments, and restricts unauthorized access', async () => {
    const { owner, outsider, boardId, listAId, listBId } = await createBoardFixture();

    const cardRes = await owner.agent
      .post(`/api/v1/lists/${listAId}/cards`)
      .send({ title: 'Audit Log Task' });
    const cardId = cardRes.body.data.card.id as string;

    await owner.agent
      .patch(`/api/v1/cards/${cardId}/move`)
      .send({ targetListId: listBId, position: 0 });
    await owner.agent
      .post(`/api/v1/cards/${cardId}/comments`)
      .send({ content: 'Moved to destination' });

    const activityRes = await owner.agent.get(`/api/v1/boards/${boardId}/activity`);
    expect(activityRes.status).toBe(200);
    const actions = (
      activityRes.body.data.activities as Array<{ action: string }>
    ).map((a) => a.action);
    expect(actions).toContain('CARD_CREATED');
    expect(actions).toContain('CARD_MOVED');
    expect(actions).toContain('COMMENT_ADDED');

    const outsiderActivity = await outsider.agent.get(`/api/v1/boards/${boardId}/activity`);
    expect(outsiderActivity.status).toBe(403);
  });

  it('duplicates, archives, restores, and deletes cards', async () => {
    const { owner, boardId, listAId } = await createBoardFixture();

    const cardRes = await owner.agent
      .post(`/api/v1/lists/${listAId}/cards`)
      .send({ title: 'Original Card', description: 'Spec notes', priority: 'HIGH' });
    const cardId = cardRes.body.data.card.id as string;

    await owner.agent
      .post(`/api/v1/cards/${cardId}/comments`)
      .send({ content: 'Private comment' });

    // Duplicate card -> copies title/description/priority, omits comments
    const dupRes = await owner.agent.post(`/api/v1/cards/${cardId}/duplicate`).send({});
    expect(dupRes.status).toBe(201);
    const dupId = dupRes.body.data.card.id as string;
    expect(dupRes.body.data.card.title).toBe('Original Card (Copy)');
    expect(dupRes.body.data.card.commentCount).toBe(0);

    // Archive original card -> hidden from active board, visible in archived endpoint
    const archiveRes = await owner.agent
      .patch(`/api/v1/cards/${cardId}/archive`)
      .send({ archived: true });
    expect(archiveRes.status).toBe(200);
    expect(archiveRes.body.data.card.isArchived).toBe(true);

    const activeBoard = await owner.agent.get(`/api/v1/boards/${boardId}`);
    const activeIds = (
      activeBoard.body.data.board.lists[0].cards as Array<{ id: string }>
    ).map((c) => c.id);
    expect(activeIds).toEqual([dupId]);

    const archivedList = await owner.agent.get(`/api/v1/boards/${boardId}/cards/archived`);
    expect(archivedList.status).toBe(200);
    expect(archivedList.body.data.cards.map((c: { id: string }) => c.id)).toEqual([cardId]);

    // Restore archived card
    const restoreRes = await owner.agent.patch(`/api/v1/cards/${cardId}/restore`);
    expect(restoreRes.status).toBe(200);
    expect(restoreRes.body.data.card.isArchived).toBe(false);

    // Delete duplicated card
    const deleteRes = await owner.agent.delete(`/api/v1/cards/${dupId}`);
    expect(deleteRes.status).toBe(200);
  });
});

