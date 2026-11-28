import { describe, expect, it, vi, beforeEach } from 'vitest';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-at-least-32-characters-long';

const queryRawMock = vi.fn();

vi.mock('../config/prisma.js', () => ({
  prisma: {
    $queryRaw: queryRawMock,
  },
  connectDatabase: vi.fn(),
  disconnectDatabase: vi.fn(),
}));

const { createApp } = await import('../app.js');

describe('Health endpoint', () => {
  const app = createApp();

  beforeEach(() => {
    queryRawMock.mockReset();
  });

  it('reports database as connected when query succeeds', async () => {
    queryRawMock.mockResolvedValueOnce([{ '?column?': 1 }]);

    const response = await request(app).get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe('ok');
    expect(response.body.data.database).toBe('connected');
  });

  it('reports database as disconnected when query fails', async () => {
    queryRawMock.mockRejectedValueOnce(new Error('Connection refused'));

    const response = await request(app).get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe('ok');
    expect(response.body.data.database).toBe('disconnected');
  });
});

