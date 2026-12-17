import { ERROR_CODES } from '../shared/schemas/errors.js';
import { AppError } from '../utils/AppError.js';

export function notFoundHandler(req, _res, next) {
  next(new AppError(ERROR_CODES.NOT_FOUND, `Route not found: ${req.method} ${req.originalUrl}`));
}

