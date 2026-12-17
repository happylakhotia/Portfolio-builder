import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { uploadResumeMiddleware } from '../middleware/upload.js';
import { validatePdf } from '../middleware/validatePdf.js';
import { validate } from '../middleware/validate.js';
import { uploadRateLimiter } from '../middleware/rateLimit.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  uploadResumeController,
  getResumeStatusController,
  retryResumeController,
  getResumeFileController,
} from '../controllers/resumes.controller.js';

const router = Router();

const idParamSchema = z.object({
  id: z.string().uuid('Invalid resume ID'),
});

router.use(requireAuth);

router.post(
  '/',
  uploadRateLimiter,
  uploadResumeMiddleware,
  validatePdf,
  asyncHandler(uploadResumeController)
);

router.get('/:id', validate(idParamSchema, 'params'), asyncHandler(getResumeStatusController));
router.post('/:id/retry', validate(idParamSchema, 'params'), asyncHandler(retryResumeController));
router.get('/:id/file', validate(idParamSchema, 'params'), asyncHandler(getResumeFileController));

export default router;

