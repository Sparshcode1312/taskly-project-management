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

describe('Lists & Cards APIs', () => {
  const app = createApp();

  async function setupBoard() {
    const agent = request.agent(app);
    await agent.post('/api/v1/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123',
    });

    const wsRes = await agent.post('/api/v1/workspaces').send({ name: 'Design Ops' });
    const workspaceId = wsRes.body.data.workspace.id as string;

    const boardA = await agent
      .post(`/api/v1/workspaces/${workspaceId}/boards`)
      .send({ title: 'Board A' });
    const boardB = await agent
      .post(`/api/v1/workspaces/${workspaceId}/boards`)
      .send({ title: 'Board B' });

    return {
      agent,
      boardAId: boardA.body.data.board.id as string,
      boardBId: boardB.body.data.board.id as string,
    };
  }

  beforeEach(() => {
    mockDb.reset();
  });

  it('creates, renames, reorders, and deletes lists', async () => {
    const { agent, boardAId } = await setupBoard();

    const list1 = await agent
      .post(`/api/v1/boards/${boardAId}/lists`)
      .send({ title: 'Backlog' });
    const list2 = await agent
      .post(`/api/v1/boards/${boardAId}/lists`)
      .send({ title: 'In Progress' });
    expect(list1.status).toBe(201);
    expect(list2.status).toBe(201);

    const list1Id = list1.body.data.list.id as string;
    const list2Id = list2.body.data.list.id as string;

    // Rename list
    const renameRes = await agent
      .patch(`/api/v1/lists/${list1Id}`)
      .send({ title: 'Triage' });
    expect(renameRes.status).toBe(200);
    expect(renameRes.body.data.list.title).toBe('Triage');

    // Reorder list 2 to position 0
    const reorderRes = await agent
      .patch(`/api/v1/lists/${list2Id}/reorder`)
      .send({ position: 0 });
    expect(reorderRes.status).toBe(200);
    expect(reorderRes.body.data.lists[0]).toEqual({ id: list2Id, position: 0 });
    expect(reorderRes.body.data.lists[1]).toEqual({ id: list1Id, position: 1 });

    // Delete list 1
    const deleteRes = await agent.delete(`/api/v1/lists/${list1Id}`);
    expect(deleteRes.status).toBe(200);
  });

  it('creates, updates priority & due date, moves between lists, rejects cross-board move, and deletes cards', async () => {
    const { agent, boardAId, boardBId } = await setupBoard();

    const todoRes = await agent
      .post(`/api/v1/boards/${boardAId}/lists`)
      .send({ title: 'To Do' });
    const doingRes = await agent
      .post(`/api/v1/boards/${boardAId}/lists`)
      .send({ title: 'Doing' });
    const foreignListRes = await agent
      .post(`/api/v1/boards/${boardBId}/lists`)
      .send({ title: 'Foreign List' });

    const todoId = todoRes.body.data.list.id as string;
    const doingId = doingRes.body.data.list.id as string;
    const foreignListId = foreignListRes.body.data.list.id as string;

    // Create card
    const cardRes = await agent
      .post(`/api/v1/lists/${todoId}/cards`)
      .send({ title: 'Implement OAuth flow', priority: 'MEDIUM' });
    expect(cardRes.status).toBe(201);
    const cardId = cardRes.body.data.card.id as string;

    // Update priority, description, due date
    const updateRes = await agent.patch(`/api/v1/cards/${cardId}`).send({
      title: 'Implement Cookie JWT Auth',
      description: 'Use HTTP-only cookies',
      priority: 'HIGH',
      dueDate: '2026-12-15T12:00:00.000Z',
    });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.card.priority).toBe('HIGH');
    expect(updateRes.body.data.card.dueDate).toContain('2026-12-15');

    // Move card to Doing list (same board)
    const moveRes = await agent.patch(`/api/v1/cards/${cardId}/move`).send({
      targetListId: doingId,
      position: 0,
    });
    expect(moveRes.status).toBe(200);
    expect(moveRes.body.data.card.listId).toBe(doingId);
    expect(moveRes.body.data.card.position).toBe(0);

    // Reject cross-board card move
    const crossBoardRes = await agent.patch(`/api/v1/cards/${cardId}/move`).send({
      targetListId: foreignListId,
      position: 0,
    });
    expect(crossBoardRes.status).toBe(400);
    expect(crossBoardRes.body.error.code).toBe('INVALID_CROSS_BOARD_MOVE');

    // Delete card
    const deleteRes = await agent.delete(`/api/v1/cards/${cardId}`);
    expect(deleteRes.status).toBe(200);
  });
});

