import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { deleteMeController } from '../controllers/me.controller.js';

const router = Router();

router.use(requireAuth);
router.delete('/', asyncHandler(deleteMeController));

export default router;

