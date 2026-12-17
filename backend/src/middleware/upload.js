import multer from 'multer';
import { env } from '../config/env.js';
import { ERROR_CODES } from '../shared/schemas/errors.js';
import { AppError } from '../utils/AppError.js';

const maxBytes = env.MAX_FILE_SIZE_MB * 1024 * 1024;

/**
 * Multer memory-only PDF uploader. Never writes uploads to local disk.
 */
const uploader = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: maxBytes,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    const isPdfMime = file.mimetype === 'application/pdf';
    const isPdfName = file.originalname?.toLowerCase().endsWith('.pdf');
    if (!isPdfMime && !isPdfName) {
      return cb(new AppError(ERROR_CODES.INVALID_FILE_TYPE));
    }
    return cb(null, true);
  },
});

export const uploadResumeMiddleware = uploader.single('resume');

