import { PrismaClient } from '@prisma/client';
import { env, isDatabaseConfigured } from '../config/env.js';

const globalForPrisma = globalThis;

/**
 * Singleton Prisma ORM client for Postgres queries.
 * Instantiated only when DATABASE_URL is configured so health/test boots stay clean.
 * @type {import('@prisma/client').PrismaClient | null}
 */
export const prisma = isDatabaseConfigured()
  ? globalForPrisma.__portfolifyPrisma ||
    new PrismaClient({
      log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    })
  : null;

if (env.NODE_ENV !== 'production' && prisma) {
  globalForPrisma.__portfolifyPrisma = prisma;
}

/**
 * Serializes a Prisma `Resume` model record into the API snake_case payload.
 * @param {object | null} row
 * @returns {object | null}
 */
export function serializeResume(row) {
  if (!row) return null;
  return {
    id: row.id,
    user_id: row.userId,
    storage_path: row.storagePath,
    file_name: row.fileName,
    file_size: row.fileSize,
    file_hash: row.fileHash,
    page_count: row.pageCount,
    status: row.status,
    error_code: row.errorCode,
    error_message: row.errorMessage,
    parser: row.parser,
    llm_model: row.llmModel,
    timings: row.timings || {},
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  };
}

/**
 * Serializes a Prisma `Portfolio` model record into the API snake_case payload.
 * @param {object | null} row
 * @returns {object | null}
 */
export function serializePortfolio(row) {
  if (!row) return null;
  return {
    id: row.id,
    user_id: row.userId,
    resume_id: row.resumeId,
    data: row.data,
    meta: row.meta || {},
    theme: row.theme,
    accent_color: row.accentColor,
    section_order: row.sectionOrder,
    hidden_sections: row.hiddenSections,
    slug: row.slug,
    is_published: row.isPublished,
    published_at: row.publishedAt,
    view_count: row.viewCount,
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  };
}

