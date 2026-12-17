import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  signupController,
  loginController,
  guestController,
  meController,
  logoutController,
} from '../controllers/auth.controller.js';

const router = Router();

const SignupSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Please enter a valid email address').max(160),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

const LoginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').max(160),
  password: z.string().min(1, 'Password is required').max(128),
});

router.post('/signup', validate(SignupSchema, 'body'), asyncHandler(signupController));
router.post('/login', validate(LoginSchema, 'body'), asyncHandler(loginController));
router.post('/guest', asyncHandler(guestController));
router.get('/me', requireAuth, asyncHandler(meController));
router.post('/logout', asyncHandler(logoutController));

export default router;

