import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { ERROR_CODES, FRIENDLY_ERROR_MESSAGES } from '../shared/schemas/errors.js';

/**
 * Rate limiter for resume uploads, keyed by authenticated user ID and falling back to IP.
 */
export const uploadRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: env.UPLOADS_PER_HOUR,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  keyGenerator(req) {
    return req.user?.id || req.ip || 'unknown';
  },
  handler(_req, res) {
    res.status(429).json({
      success: false,
      error: {
        code: ERROR_CODES.RATE_LIMITED,
        message: FRIENDLY_ERROR_MESSAGES.RATE_LIMITED,
      },
    });
  },
});

/**
 * General API rate limiter for public and authenticated endpoints.
 */
export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  keyGenerator(req) {
    return req.user?.id || req.ip || 'unknown';
  },
  handler(_req, res) {
    res.status(429).json({
      success: false,
      error: {
        code: ERROR_CODES.RATE_LIMITED,
        message: FRIENDLY_ERROR_MESSAGES.RATE_LIMITED,
      },
    });
  },
});

