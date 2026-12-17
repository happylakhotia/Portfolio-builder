import multer from 'multer';
import { ZodError } from 'zod';
import { logger } from '../lib/logger.js';
import { ERROR_CODES, FRIENDLY_ERROR_MESSAGES } from '../shared/schemas/errors.js';
import { AppError } from '../utils/AppError.js';

/**
 * Global error handler serializing all errors into the canonical API error envelope.
 */
export function errorHandler(err, req, res, _next) {
  let appErr = err;

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      appErr = new AppError(ERROR_CODES.FILE_TOO_LARGE);
    } else {
      appErr = new AppError(ERROR_CODES.INVALID_FILE_TYPE, err.message);
    }
  } else if (err instanceof ZodError) {
    appErr = new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      'Validation failed.',
      422,
      err.flatten()
    );
  } else if (!(err instanceof AppError)) {
    logger.error({ err, reqId: req.id }, 'Unhandled server error');
    appErr = new AppError(ERROR_CODES.INTERNAL_ERROR, FRIENDLY_ERROR_MESSAGES.INTERNAL_ERROR, 500);
  }

  const payload = {
    success: false,
    error: {
      code: appErr.code,
      message: appErr.message,
      ...(appErr.details !== undefined ? { details: appErr.details } : {}),
    },
  };

  res.status(appErr.status).json(payload);
}

