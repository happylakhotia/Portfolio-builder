import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  PortfolioPatchSchema,
  PublishSchema,
} from '../shared/schemas/portfolioPatch.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  listPortfoliosController,
  getPortfolioController,
  patchPortfolioController,
  checkSlugController,
  publishPortfolioController,
  unpublishPortfolioController,
  exportPortfolioController,
  deletePortfolioController,
} from '../controllers/portfolios.controller.js';

const router = Router();

const idParamSchema = z.object({
  id: z.string().uuid('Invalid portfolio ID'),
});

const slugQuerySchema = z.object({
  slug: z.string().trim().min(1, 'slug query parameter is required').max(60),
  excludeId: z.string().uuid().optional(),
});

router.use(requireAuth);

router.get('/', asyncHandler(listPortfoliosController));
router.get('/slug-available', validate(slugQuerySchema, 'query'), asyncHandler(checkSlugController));

router.get('/:id', validate(idParamSchema, 'params'), asyncHandler(getPortfolioController));
router.patch(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(PortfolioPatchSchema, 'body'),
  asyncHandler(patchPortfolioController)
);
router.post(
  '/:id/publish',
  validate(idParamSchema, 'params'),
  validate(PublishSchema, 'body'),
  asyncHandler(publishPortfolioController)
);
router.delete(
  '/:id/publish',
  validate(idParamSchema, 'params'),
  asyncHandler(unpublishPortfolioController)
);
router.get('/:id/export', validate(idParamSchema, 'params'), asyncHandler(exportPortfolioController));
router.delete('/:id', validate(idParamSchema, 'params'), asyncHandler(deletePortfolioController));

export default router;

