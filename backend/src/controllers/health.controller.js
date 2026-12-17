import { env, isDatabaseConfigured, isSupabaseConfigured } from '../config/env.js';
import { prisma } from '../lib/prisma.js';

/**
 * Health check reporting process uptime, Prisma Postgres reachability, and LLM availability.
 */
export async function getHealth(req, res) {
  let dbReachable = false;
  const db = req.app?.locals?.prisma || prisma;

  if (db) {
    try {
      await db.$queryRaw`SELECT 1`;
      dbReachable = true;
    } catch {
      dbReachable = false;
    }
  }

  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      orm: 'prisma',
      dbConfigured: isDatabaseConfigured(),
      supabaseConfigured: isSupabaseConfigured(),
      dbReachable,
      llmEnabled: Boolean(env.GEMINI_API_KEY) || env.LLM_MOCK || process.env.LLM_MOCK === 'true',
      llmModel: env.GEMINI_API_KEY
        ? env.GEMINI_MODEL
        : env.LLM_MOCK || process.env.LLM_MOCK === 'true'
        ? 'mock-gemini'
        : null,
    },
  });
}
