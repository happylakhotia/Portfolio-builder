import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootEnvPath = path.resolve(__dirname, '../../../.env');
const backendEnvPath = path.resolve(__dirname, '../../.env');

// Load backend/.env if present, then root .env without overriding process.env
dotenv.config({ path: backendEnvPath });
dotenv.config({ path: rootEnvPath });

const EnvSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  WEB_ORIGIN: z.string().default('http://localhost:5173'),
  PUBLIC_BASE_URL: z
    .string()
    .default(process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:5000'),
  JWT_SECRET: z.string().default('portfolify-dev-jwt-secret-change-in-prod'),
  DATABASE_URL: z.string().default(''),
  DIRECT_URL: z.string().default(''),
  SUPABASE_URL: z.string().default(''),
  SUPABASE_ANON_KEY: z.string().default(''),
  SUPABASE_SERVICE_ROLE_KEY: z.string().default(''),
  GEMINI_API_KEY: z.string().default(''),
  GEMINI_MODEL: z.string().default('gemini-2.5-flash'),
  LLM_MOCK: z
    .string()
    .optional()
    .default('false')
    .transform((v) => v === 'true' || v === '1'),
  MAX_FILE_SIZE_MB: z.coerce.number().positive().default(5),
  MAX_PAGES: z.coerce.number().int().positive().default(6),
  LLM_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
  QUEUE_CONCURRENCY: z.coerce.number().int().positive().default(3),
  UPLOADS_PER_HOUR: z.coerce.number().int().positive().default(15),
  LOG_LEVEL: z.string().default('info'),
});

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

/**
 * Validated, frozen runtime configuration.
 */
export const env = Object.freeze(parsed.data);

/**
 * Returns true when Supabase URL and keys are configured.
 * @returns {boolean}
 */
export function isSupabaseConfigured() {
  return Boolean(env.SUPABASE_URL && env.SUPABASE_ANON_KEY && env.SUPABASE_SERVICE_ROLE_KEY);
}

/**
 * Returns true when a Postgres DATABASE_URL is configured for Prisma ORM.
 * @returns {boolean}
 */
export function isDatabaseConfigured() {
  return Boolean(env.DATABASE_URL);
}

