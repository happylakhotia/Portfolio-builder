import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { prisma } from './lib/prisma.js';
import { pipelineQueue, recoverStuckJobs } from './pipeline/queue.js';
import { createApp } from './app.js';

const app = createApp();

const server = app.listen(env.PORT, async () => {
  logger.info(
    { port: env.PORT, env: env.NODE_ENV, publicBaseUrl: env.PUBLIC_BASE_URL },
    'Portfolify API server listening'
  );

  try {
    const recovered = await recoverStuckJobs();
    if (recovered > 0) {
      logger.info({ count: recovered }, 'Recovered stuck resume jobs on boot');
    }
  } catch (err) {
    logger.warn({ err: err?.message }, 'Stuck job recovery skipped');
  }
});

async function shutdown(signal) {
  logger.info({ signal }, 'Shutting down API server');
  server.close(async () => {
    await pipelineQueue.onIdle();
    if (prisma) {
      await prisma.$disconnect();
    }
    logger.info('In-process queue drained and Prisma disconnected; exiting');
    process.exit(0);
  });

  // Force exit if connections hang beyond 10s
  setTimeout(() => {
    logger.warn('Forced shutdown after timeout');
    process.exit(1);
  }, 10000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
