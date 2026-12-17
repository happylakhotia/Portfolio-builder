import {
  createResumeUpload,
  getResumeStatus,
  retryResume,
  getResumeSignedUrl,
} from '../services/resume.service.js';

export async function uploadResumeController(req, res) {
  const result = await createResumeUpload({
    user: req.user,
    db: req.prisma,
    file: req.file,
    pageCount: req.pdfPageCount,
    storageClient: req.app?.locals?.storageClient,
    enqueue: req.app?.locals?.enqueueResume,
  });

  const statusCode = result.deduped || result.status === 'ready' ? 200 : 202;
  res.status(statusCode).json({
    success: true,
    data: {
      resumeId: result.resumeId,
      status: result.status,
      ...(result.portfolioId ? { portfolioId: result.portfolioId } : {}),
    },
  });
}

export async function getResumeStatusController(req, res) {
  const data = await getResumeStatus({
    user: req.user,
    db: req.prisma,
    resumeId: req.params.id,
  });
  res.status(200).json({ success: true, data });
}

export async function retryResumeController(req, res) {
  const data = await retryResume({
    user: req.user,
    db: req.prisma,
    resumeId: req.params.id,
    enqueue: req.app?.locals?.enqueueResume,
  });
  res.status(202).json({ success: true, data });
}

export async function getResumeFileController(req, res) {
  const data = await getResumeSignedUrl({
    user: req.user,
    db: req.prisma,
    resumeId: req.params.id,
    storageClient: req.app?.locals?.storageClient,
  });
  res.status(200).json({ success: true, data });
}
