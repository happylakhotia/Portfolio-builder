import { ERROR_STATUS, FRIENDLY_ERROR_MESSAGES } from '../shared/schemas/errors.js';

/**
 * Operational application error carrying canonical error code and HTTP status.
 */
export class AppError extends Error {
  /**
   * @param {string} code
   * @param {string} [message]
   * @param {number} [status]
   * @param {unknown} [details]
   */
  constructor(code, message, status, details) {
    super(message || FRIENDLY_ERROR_MESSAGES[code] || 'Unexpected error');
    this.name = 'AppError';
    this.code = code;
    this.status = status || ERROR_STATUS[code] || 500;
    if (details !== undefined) {
      this.details = details;
    }
  }
}

