import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/prisma.js';
import { createApp } from './app.js';

async function bootstrap(): Promise<void> {
  const app = createApp();

  try {
    await connectDatabase();
    console.info('[Database] Connected to PostgreSQL');
  } catch (error) {
    console.warn(
      '[Database] Could not connect to PostgreSQL on startup. Check DATABASE_URL and ensure PostgreSQL is running.',
      error instanceof Error ? error.message : error
    );
  }

  const server = app.listen(env.PORT, () => {
    console.info(`[Server] API running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = async (signal: string): Promise<void> => {
    console.info(`[Server] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
}

void bootstrap();

