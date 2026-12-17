import { getPdfJs } from '../lib/pdfjs.js';
import { env } from '../config/env.js';
import { ERROR_CODES } from '../shared/schemas/errors.js';
import { AppError } from '../utils/AppError.js';

/**
 * Validates that an uploaded file is a genuine PDF (`%PDF-` magic bytes),
 * is not corrupted or password-protected, and does not exceed MAX_PAGES.
 */
export async function validatePdf(req, _res, next) {
  try {
    if (!req.file || !req.file.buffer) {
      throw new AppError(ERROR_CODES.NO_FILE);
    }

    const buf = req.file.buffer;
    if (buf.length < 5 || buf.subarray(0, 5).toString('ascii') !== '%PDF-') {
      throw new AppError(
        ERROR_CODES.INVALID_FILE_TYPE,
        'Uploaded file does not have valid PDF magic bytes.'
      );
    }

    let doc;
    try {
      const pdfjsLib = await getPdfJs();
      const loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(buf),
        useSystemFonts: true,
        disableFontFace: true,
        verbosity: 0,
      });
      doc = await loadingTask.promise;
    } catch {
      throw new AppError(ERROR_CODES.PDF_PARSE_FAILED);
    }

    const pageCount = doc.numPages || 0;
    await doc.destroy();

    if (pageCount < 1) {
      throw new AppError(ERROR_CODES.PDF_PARSE_FAILED);
    }

    if (pageCount > env.MAX_PAGES) {
      throw new AppError(
        ERROR_CODES.TOO_MANY_PAGES,
        `Resumes are limited to ${env.MAX_PAGES} pages (received ${pageCount}).`
      );
    }

    req.pdfPageCount = pageCount;
    next();
  } catch (err) {
    next(err);
  }
}

