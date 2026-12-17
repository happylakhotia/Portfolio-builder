/**
 * Canonical API error codes, HTTP status mappings, and friendly UI messages.
 * Shared across backend services/middleware and frontend error handlers.
 */
export const ERROR_CODES = Object.freeze({
  NO_FILE: 'NO_FILE',
  INVALID_FILE_TYPE: 'INVALID_FILE_TYPE',
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  TOO_MANY_PAGES: 'TOO_MANY_PAGES',
  PDF_PARSE_FAILED: 'PDF_PARSE_FAILED',
  NO_EXTRACTABLE_TEXT: 'NO_EXTRACTABLE_TEXT',
  NOT_A_RESUME: 'NOT_A_RESUME',
  PROCESSING_FAILED: 'PROCESSING_FAILED',
  UNAUTHORIZED: 'UNAUTHORIZED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  EMAIL_TAKEN: 'EMAIL_TAKEN',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  SLUG_TAKEN: 'SLUG_TAKEN',
  SLUG_INVALID: 'SLUG_INVALID',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
});

export const ERROR_STATUS = Object.freeze({
  NO_FILE: 400,
  INVALID_FILE_TYPE: 415,
  FILE_TOO_LARGE: 413,
  TOO_MANY_PAGES: 422,
  PDF_PARSE_FAILED: 422,
  NO_EXTRACTABLE_TEXT: 422,
  NOT_A_RESUME: 422,
  PROCESSING_FAILED: 502,
  UNAUTHORIZED: 401,
  INVALID_CREDENTIALS: 401,
  EMAIL_TAKEN: 409,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  SLUG_TAKEN: 409,
  SLUG_INVALID: 422,
  VALIDATION_ERROR: 422,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
});

export const FRIENDLY_ERROR_MESSAGES = Object.freeze({
  NO_FILE: 'Please select a PDF resume to upload.',
  INVALID_FILE_TYPE: 'Only PDF files are supported. Export your resume as a .pdf and try again.',
  FILE_TOO_LARGE: 'Your PDF exceeds the maximum allowed file size.',
  TOO_MANY_PAGES: 'Resumes are limited to 6 pages. Please upload a shorter PDF.',
  PDF_PARSE_FAILED: 'We could not read this PDF. Make sure it is not corrupted or password-protected.',
  NO_EXTRACTABLE_TEXT: 'Looks like a scanned PDF. Export your resume from Word or Google Docs and try again.',
  NOT_A_RESUME: 'This file does not look like a resume or CV. Please upload a resume PDF.',
  PROCESSING_FAILED: 'Something went wrong while building your portfolio. Please retry.',
  UNAUTHORIZED: 'Your session expired. Please log in again.',
  INVALID_CREDENTIALS: 'Invalid email or password.',
  EMAIL_TAKEN: 'An account with this email already exists.',
  FORBIDDEN: 'You do not have permission to access this resource.',
  NOT_FOUND: 'We could not find what you were looking for.',
  SLUG_TAKEN: 'That custom URL is already taken. Try another slug.',
  SLUG_INVALID: 'Slugs must be 3-40 lowercase letters, numbers, or hyphens and cannot use reserved words.',
  VALIDATION_ERROR: 'Some fields look invalid. Please review your input.',
  RATE_LIMITED: 'Too many uploads or requests right now. Please wait a bit and try again.',
  INTERNAL_ERROR: 'Unexpected server error. Please try again.',
});

