import PQueue from 'p-queue';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { logger } from '../lib/logger.js';
import { runPipeline } from './runPipeline.js';

/**
 * In-process async job queue.
 * Trade-off: avoids Redis operational overhead at campus-assessment scale;
 * in multi-instance production this swaps cleanly to BullMQ or Supabase Queues.
 */
export const pipelineQueue = new PQueue({
  concurrency: env.QUEUE_CONCURRENCY,
});

const enqueuedIds = new Set();

/**
 * Enqueues a resume processing job onto the in-process worker queue.
 * @param {string} resumeId
 * @returns {Promise<unknown>}
 */
export function enqueueResume(resumeId) {
  if (enqueuedIds.has(resumeId)) {
    return Promise.resolve();
  }
  enqueuedIds.add(resumeId);

  return pipelineQueue
    .add(() => runPipeline(resumeId))
    .finally(() => {
      enqueuedIds.delete(resumeId);
    });
}

/**
 * Crash recovery: on server boot, finds rows stuck in non-final states
 * for longer than 5 minutes via Prisma and re-queues them.
 * @returns {Promise<number>}
 */
export async function recoverStuckJobs() {
  if (!prisma) return 0;

  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
  try {
    const stuck = await prisma.resume.findMany({
      where: {
        status: {
          in: ['queued', 'extracting', 'parsing', 'verifying', 'building'],
        },
        updatedAt: {
          lt: fiveMinutesAgo,
        },
      },
      select: { id: true },
    });

    for (const row of stuck) {
      logger.info({ resumeId: row.id }, 'Re-queuing stuck resume job');
      enqueueResume(row.id);
    }

    return stuck.length;
  } catch (err) {
    logger.warn({ err: err?.message }, 'Could not check for stuck resume jobs on boot');
    return 0;
  }
}
