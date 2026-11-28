import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-at-least-32-characters-long';
process.env.COOKIE_NAME = 'pmt_auth_token';

interface MockUserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  avatarUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const usersStore = new Map<string, MockUserRecord>();

const prismaMock = {
  $queryRaw: vi.fn(),
  user: {
    findUnique: vi.fn(
      async ({
        where,
        select,
      }: {
        where: { id?: string; email?: string };
        select: Record<string, boolean>;
      }) => {
        const user = where.id
          ? usersStore.get(where.id)
          : Array.from(usersStore.values()).find((u) => u.email === where.email);

        if (!user) {
          return null;
        }

        const result: Record<string, unknown> = {};
        for (const [key, enabled] of Object.entries(select)) {
          if (enabled && key in user) {
            result[key] = user[key as keyof MockUserRecord];
          }
        }
        return result;
      }
    ),
    create: vi.fn(
      async ({
        data,
        select,
      }: {
        data: { name: string; email: string; passwordHash: string };
        select: Record<string, boolean>;
      }) => {
        const now = new Date();
        const record: MockUserRecord = {
          id: `user_${usersStore.size + 1}`,
          name: data.name,
          email: data.email,
          passwordHash: data.passwordHash,
          avatarUrl: null,
          createdAt: now,
          updatedAt: now,
        };
        usersStore.set(record.id, record);

        const result: Record<string, unknown> = {};
        for (const [key, enabled] of Object.entries(select)) {
          if (enabled && key in record) {
            result[key] = record[key as keyof MockUserRecord];
          }
        }
        return result;
      }
    ),
  },
};

vi.mock('../config/prisma.js', () => ({
  prisma: prismaMock,
  connectDatabase: vi.fn(),
  disconnectDatabase: vi.fn(),
}));

const { createApp } = await import('../app.js');

describe('Auth endpoints', () => {
  const app = createApp();

  beforeEach(() => {
    usersStore.clear();
    vi.clearAllMocks();
  });

  it('registers a user, sets an HTTP-only cookie, and omits passwordHash', async () => {
    const response = await request(app).post('/api/v1/auth/register').send({
      name: 'Alice Johnson',
      email: 'Alice@Example.com',
      password: 'Password123',
    });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.user.email).toBe('alice@example.com');
    expect(response.body.data.user.passwordHash).toBeUndefined();

    const setCookieHeader = response.headers['set-cookie'];
    expect(setCookieHeader).toBeDefined();
    expect(setCookieHeader[0]).toContain('pmt_auth_token=');
    expect(setCookieHeader[0]).toContain('HttpOnly');
  });

  it('rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Alice Johnson',
      email: 'alice@example.com',
      password: 'Password123',
    });

    const duplicate = await request(app).post('/api/v1/auth/register').send({
      name: 'Alice Two',
      email: 'alice@example.com',
      password: 'Password123',
    });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.success).toBe(false);
    expect(duplicate.body.error.code).toBe('EMAIL_IN_USE');
  });

  it('validates registration payload using Zod', async () => {
    const response = await request(app).post('/api/v1/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'weak',
    });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(response.body.error.details)).toBe(true);
  });

  it('logs in an existing user, accesses /me with cookie, and logs out', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Bob Smith',
      email: 'bob@example.com',
      password: 'Password123',
    });

    const agent = request.agent(app);

    const badLogin = await agent.post('/api/v1/auth/login').send({
      email: 'bob@example.com',
      password: 'WrongPassword1',
    });
    expect(badLogin.status).toBe(401);

    const loginRes = await agent.post('/api/v1/auth/login').send({
      email: 'bob@example.com',
      password: 'Password123',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.email).toBe('bob@example.com');
    expect(loginRes.body.data.user.passwordHash).toBeUndefined();

    const meRes = await agent.get('/api/v1/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('bob@example.com');

    const logoutRes = await agent.post('/api/v1/auth/logout');
    expect(logoutRes.status).toBe(200);

    const meAfterLogout = await agent.get('/api/v1/auth/me');
    expect(meAfterLogout.status).toBe(401);
  });

  it('rejects unauthenticated access to /me', async () => {
    const response = await request(app).get('/api/v1/auth/me');
    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });
});

