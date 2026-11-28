import type { Request, Response } from 'express';
import { prisma } from '../../config/prisma.js';
import { sendSuccess } from '../../utils/api-response.js';

export const healthController = {
  async check(_req: Request, res: Response): Promise<void> {
    let database: 'connected' | 'disconnected' = 'disconnected';

    try {
      await prisma.$queryRaw`SELECT 1`;
      database = 'connected';
    } catch {
      database = 'disconnected';
    }

    sendSuccess(res, {
      status: 'ok',
      service: 'project-management-api',
      database,
      timestamp: new Date().toISOString(),
    });
  },
};

