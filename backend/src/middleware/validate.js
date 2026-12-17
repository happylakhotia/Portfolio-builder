import { ERROR_CODES } from '../shared/schemas/errors.js';
import { AppError } from '../utils/AppError.js';

/**
 * Express 5 middleware factory validating `req[source]` against a Zod schema.
 * Uses `Object.defineProperty` for `query` because Express 5 exposes `req.query` as a getter.
 * @param {import('zod').ZodSchema} schema
 * @param {'body' | 'params' | 'query'} [source]
 * @returns {import('express').RequestHandler}
 */
export function validate(schema, source = 'body') {
  return function validateRequest(req, _res, next) {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return next(
        new AppError(
          ERROR_CODES.VALIDATION_ERROR,
          'Request validation failed.',
          422,
          result.error.flatten()
        )
      );
    }

    if (source === 'query') {
      Object.defineProperty(req, 'query', {
        value: result.data,
        writable: true,
        configurable: true,
        enumerable: true,
      });
    } else {
      req[source] = result.data;
    }

    return next();
  };
}
