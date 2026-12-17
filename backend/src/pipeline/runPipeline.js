import { prisma as defaultPrisma } from '../lib/prisma.js';
import { adminClient } from '../lib/supabase.js';
import { memoryStorageClient } from '../lib/memoryStorage.js';
import { logger } from '../lib/logger.js';
import { ERROR_CODES, FRIENDLY_ERROR_MESSAGES } from '../shared/schemas/errors.js';
import { AppError } from '../utils/AppError.js';
import { extractPdfContent } from './extract.js';
import { parseResumeContent } from './parse.js';
import { verifyProfileGrounding } from './verify.js';
import { normalizeProfile } from './normalize.js';

/**
 * Runs the full async resume-to-portfolio pipeline for a given `resumeId`:
 * extracting -> parsing -> verifying -> building -> ready (or failed).
 * Uses Prisma ORM for all database state transitions (triggering Supabase Realtime updates)
 * and Supabase Storage (`adminClient`) for downloading the private PDF.
 * Never logs raw resume text or PII.
 * @param {string} resumeId
 * @param {object} [deps] Optional dependency overrides for unit/integration tests
 * @returns {Promise<{ resumeId: string, portfolioId: string | null, status: string, errorCode?: string }>}
 */
export async function runPipeline(resumeId, deps = {}) {
  const db = deps.prisma || defaultPrisma;
  const storage = (deps.storageClient || adminClient || memoryStorageClient).storage;

  if (!db) {
    throw new AppError(ERROR_CODES.INTERNAL_ERROR, 'Prisma database client unavailable in worker.');
  }
  if (!storage) {
    throw new AppError(ERROR_CODES.INTERNAL_ERROR, 'Storage client unavailable in worker.');
  }

  const timings = {};

  try {
    const resume = await db.resume.findUnique({
      where: { id: resumeId },
      select: { id: true, userId: true, storagePath: true },
    });

    if (!resume) {
      throw new AppError(ERROR_CODES.NOT_FOUND, `Resume ${resumeId} not found.`);
    }

    // 1. Extracting
    let t0 = Date.now();
    await db.resume.update({
      where: { id: resumeId },
      data: { status: 'extracting', errorCode: null, errorMessage: null },
    });

    const { data: fileBlob, error: dlErr } = await storage
      .from('resumes')
      .download(resume.storagePath);
    if (dlErr || !fileBlob) {
      throw new AppError(ERROR_CODES.PROCESSING_FAILED, 'Could not download resume PDF from storage.');
    }

    const arrayBuf = await fileBlob.arrayBuffer();
    const pdfBuffer = Buffer.from(arrayBuf);
    const extracted = await extractPdfContent(pdfBuffer);
    timings.extract = Date.now() - t0;
    logger.info({ resumeId, stage: 'extract', durationMs: timings.extract, pageCount: extracted.pageCount });

    // 2. Parsing (LLM with fallback)
    t0 = Date.now();
    await db.resume.update({
      where: { id: resumeId },
      data: {
        status: 'parsing',
        pageCount: extracted.pageCount,
        rawText: extracted.text,
        extractedLinks: extracted.links,
      },
    });
    const parsed = await parseResumeContent(extracted.text, extracted.links);
    timings.parse = Date.now() - t0;
    logger.info({ resumeId, stage: 'parse', durationMs: timings.parse, parser: parsed.parser });

    // 3. Verifying (grounding check)
    t0 = Date.now();
    await db.resume.update({
      where: { id: resumeId },
      data: {
        status: 'verifying',
        parser: parsed.parser,
        llmModel: parsed.llmModel,
      },
    });
    const verified = verifyProfileGrounding(parsed.profile, extracted.text, extracted.links);
    timings.verify = Date.now() - t0;
    logger.info({
      resumeId,
      stage: 'verify',
      durationMs: timings.verify,
      unverifiedCount: verified.unverified.length,
    });

    // 4. Building (normalize + create portfolio row)
    t0 = Date.now();
    await db.resume.update({
      where: { id: resumeId },
      data: { status: 'building' },
    });
    const normalized = normalizeProfile(verified.profile);

    const portfolioMeta = {
      parser: parsed.parser,
      unverified: verified.unverified,
      warnings: verified.warnings,
      sections: normalized.sectionsMeta,
    };

    const portfolio = await db.portfolio.create({
      data: {
        userId: resume.userId,
        resumeId: resume.id,
        data: normalized.profile,
        meta: portfolioMeta,
        theme: 'minimal',
        hiddenSections: normalized.hiddenSections,
      },
      select: { id: true },
    });

    timings.build = Date.now() - t0;
    timings.total = Object.values(timings).reduce((acc, ms) => acc + ms, 0);
    logger.info({ resumeId, stage: 'build', durationMs: timings.build, totalMs: timings.total });

    await db.resume.update({
      where: { id: resumeId },
      data: {
        status: 'ready',
        timings,
      },
    });

    return {
      resumeId,
      portfolioId: portfolio.id,
      status: 'ready',
    };
  } catch (err) {
    const code = err instanceof AppError ? err.code : ERROR_CODES.PROCESSING_FAILED;
    const safeMessage =
      err instanceof AppError
        ? err.message
        : FRIENDLY_ERROR_MESSAGES[ERROR_CODES.PROCESSING_FAILED];

    logger.error({ resumeId, stage: 'failed', errorCode: code }, 'Resume pipeline failed');

    try {
      await db.resume.update({
        where: { id: resumeId },
        data: {
          status: 'failed',
          errorCode: code,
          errorMessage: safeMessage,
          timings,
        },
      });
    } catch (updateErr) {
      logger.error({ resumeId, err: updateErr?.message }, 'Failed to mark resume as failed');
    }

    return {
      resumeId,
      portfolioId: null,
      status: 'failed',
      errorCode: code,
    };
  }
}
