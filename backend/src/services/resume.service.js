import crypto from 'node:crypto';
import { adminClient } from '../lib/supabase.js';
import { memoryStorageClient } from '../lib/memoryStorage.js';
import { serializeResume } from '../lib/prisma.js';
import { ERROR_CODES } from '../shared/schemas/errors.js';
import { AppError } from '../utils/AppError.js';
import { sha256 } from '../utils/hash.js';
import { enqueueResume } from '../pipeline/queue.js';
import { runPipeline } from '../pipeline/runPipeline.js';

/**
 * Handles PDF upload, per-user SHA-256 deduplication via Prisma,
 * private Supabase Storage upload, DB row creation, and async queue dispatch.
 */
export async function createResumeUpload({ user, db, file, pageCount, storageClient, enqueue }) {
  const fileHash = sha256(file.buffer);
  const enqueueFn = enqueue || enqueueResume;
  const storage = (storageClient || adminClient || memoryStorageClient).storage;

  // Per-user dedupe: return existing ready portfolio if same PDF was already processed
  const existing = await db.resume.findFirst({
    where: {
      userId: user.id,
      fileHash,
      status: 'ready',
    },
    include: {
      portfolios: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: { id: true },
      },
    },
  });

  if (existing && existing.portfolios?.[0]) {
    return {
      deduped: true,
      resumeId: existing.id,
      status: existing.status,
      portfolioId: existing.portfolios[0].id,
    };
  }

  if (!storage) {
    throw new AppError(ERROR_CODES.INTERNAL_ERROR, 'Storage client unavailable.');
  }

  const resumeId = crypto.randomUUID();
  const storagePath = `${user.id}/${resumeId}.pdf`;

  const { error: uploadErr } = await storage.from('resumes').upload(storagePath, file.buffer, {
    contentType: 'application/pdf',
    upsert: false,
  });

  if (uploadErr) {
    throw new AppError(ERROR_CODES.PROCESSING_FAILED, 'Failed to store uploaded PDF.');
  }

  try {
    await db.resume.create({
      data: {
        id: resumeId,
        userId: user.id,
        storagePath,
        fileName: file.originalname || 'resume.pdf',
        fileSize: file.size,
        fileHash,
        pageCount,
        status: 'queued',
      },
    });
  } catch {
    await storage.from('resumes').remove([storagePath]).catch(() => {});
    throw new AppError(ERROR_CODES.INTERNAL_ERROR, 'Failed to create resume record.');
  }

  // On Vercel serverless, background tasks freeze after response; run inline before returning.
  if (process.env.VERCEL === '1' && !enqueue) {
    const result = await runPipeline(resumeId, { prisma: db, storageClient });
    if (result.status === 'failed') {
      throw new AppError(
        result.errorCode || ERROR_CODES.PROCESSING_FAILED,
        'Resume processing failed.'
      );
    }
    return {
      deduped: false,
      resumeId,
      status: result.status,
      portfolioId: result.portfolioId,
    };
  }

  // Trigger background worker without awaiting completion
  void enqueueFn(resumeId);

  return {
    deduped: false,
    resumeId,
    status: 'queued',
    portfolioId: null,
  };
}

/**
 * Fetches resume processing status, timings, and linked portfolioId (when ready).
 */
export async function getResumeStatus({ user, db, resumeId }) {
  const resume = await db.resume.findFirst({
    where: {
      id: resumeId,
      userId: user.id,
    },
    include: {
      portfolios: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: { id: true },
      },
    },
  });

  if (!resume) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 'Resume not found.');
  }

  const serialized = serializeResume(resume);
  return {
    id: serialized.id,
    file_name: serialized.file_name,
    file_size: serialized.file_size,
    page_count: serialized.page_count,
    status: serialized.status,
    error_code: serialized.error_code,
    error_message: serialized.error_message,
    parser: serialized.parser,
    llm_model: serialized.llm_model,
    timings: serialized.timings,
    created_at: serialized.created_at,
    updated_at: serialized.updated_at,
    portfolioId: resume.status === 'ready' ? resume.portfolios?.[0]?.id || null : null,
  };
}

/**
 * Re-queues a failed resume for processing.
 */
export async function retryResume({ user, db, resumeId, enqueue }) {
  const enqueueFn = enqueue || enqueueResume;

  const resume = await db.resume.findFirst({
    where: {
      id: resumeId,
      userId: user.id,
    },
    select: { id: true, status: true },
  });

  if (!resume) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 'Resume not found.');
  }
  if (resume.status !== 'failed') {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      `Only failed resumes can be retried (current status: ${resume.status}).`
    );
  }

  await db.resume.update({
    where: { id: resumeId },
    data: {
      status: 'queued',
      errorCode: null,
      errorMessage: null,
      timings: {},
    },
  });

  void enqueueFn(resumeId);

  return {
    resumeId,
    status: 'queued',
  };
}

/**
 * Generates a short-lived (60s) signed URL to download the original PDF from private storage.
 */
export async function getResumeSignedUrl({ user, db, resumeId, storageClient }) {
  const resume = await db.resume.findFirst({
    where: {
      id: resumeId,
      userId: user.id,
    },
    select: { id: true, storagePath: true, fileName: true },
  });

  if (!resume) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 'Resume not found.');
  }

  const storage = (storageClient || adminClient || memoryStorageClient).storage;
  if (!storage) {
    throw new AppError(ERROR_CODES.INTERNAL_ERROR, 'Storage client unavailable.');
  }

  const { data: signed, error: signErr } = await storage
    .from('resumes')
    .createSignedUrl(resume.storagePath, 60);

  if (signErr || !signed?.signedUrl) {
    throw new AppError(ERROR_CODES.INTERNAL_ERROR, 'Could not create signed download URL.');
  }

  return {
    url: signed.signedUrl,
    fileName: resume.fileName,
    expiresIn: 60,
  };
}
