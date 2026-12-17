import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getPublicPortfolioJsonController,
  renderPublicPortfolioPageController,
} from '../controllers/public.controller.js';

const slugParamSchema = z.object({
  slug: z.string().trim().min(1).max(60),
});

export const publicApiRouter = Router();
publicApiRouter.get(
  '/portfolios/:slug',
  validate(slugParamSchema, 'params'),
  asyncHandler(getPublicPortfolioJsonController)
);

export const publicPageRouter = Router();
publicPageRouter.get(
  '/:slug',
  validate(slugParamSchema, 'params'),
  asyncHandler(renderPublicPortfolioPageController)
);

