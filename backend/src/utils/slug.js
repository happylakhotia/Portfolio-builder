import { SLUG_REGEX } from '../shared/schemas/portfolioPatch.js';

export const RESERVED_SLUGS = new Set([
  'api',
  'p',
  'app',
  'admin',
  'login',
  'editor',
  'dashboard',
  'docs',
  'health',
  'www',
]);

/**
 * Validates slug format and checks reserved words.
 * @param {string} rawSlug
 * @returns {{ valid: boolean, slug: string, reason?: string }}
 */
export function validateSlugFormat(rawSlug) {
  const slug = String(rawSlug ?? '').trim().toLowerCase();
  if (!SLUG_REGEX.test(slug)) {
    return {
      valid: false,
      slug,
      reason:
        'Slug must be 3-40 lowercase letters, numbers, or hyphens and cannot start or end with a hyphen.',
    };
  }
  if (RESERVED_SLUGS.has(slug)) {
    return {
      valid: false,
      slug,
      reason: `"${slug}" is a reserved path and cannot be used.`,
    };
  }
  return { valid: true, slug };
}

