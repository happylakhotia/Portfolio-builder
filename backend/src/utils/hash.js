import crypto from 'node:crypto';

/**
 * Computes a lowercase hex SHA-256 digest of a Buffer or string.
 * @param {Buffer | string} input
 * @returns {string}
 */
export function sha256(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

