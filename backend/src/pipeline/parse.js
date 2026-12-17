import { ProfileSchema } from '../shared/schemas/profile.js';
import { ERROR_CODES } from '../shared/schemas/errors.js';
import { extractProfile as extractWithLlm } from '../llm/index.js';
import { logger } from '../lib/logger.js';
import { AppError } from '../utils/AppError.js';
import { parseWithFallback } from './fallbackParser.js';

/**
 * Parses extracted resume text + hyperlinks using the configured LLM provider,
 * falling back gracefully to the heuristic parser if no key is configured or the LLM errors.
 * Throws `NOT_A_RESUME` only when the LLM explicitly classifies the document as non-resume.
 * @param {string} text
 * @param {Array<{ url: string, anchorText: string, page: number }>} links
 * @returns {Promise<{ profile: object, parser: 'llm' | 'fallback', llmModel: string | null }>}
 */
export async function parseResumeContent(text, links = []) {
  try {
    const llmResult = await extractWithLlm(text, links);

    if (llmResult) {
      if (llmResult.isResume === false) {
        throw new AppError(ERROR_CODES.NOT_A_RESUME);
      }

      const validated = ProfileSchema.safeParse(llmResult.profile);
      if (validated.success) {
        return {
          profile: validated.data,
          parser: 'llm',
          llmModel: llmResult.model || null,
        };
      }

      logger.warn(
        { stage: 'parse', reason: 'llm_schema_mismatch' },
        'LLM output failed ProfileSchema; falling back to heuristic parser'
      );
    }
  } catch (err) {
    if (err instanceof AppError && err.code === ERROR_CODES.NOT_A_RESUME) {
      throw err;
    }
    logger.warn(
      { stage: 'parse', reason: err?.message || 'llm_error' },
      'LLM extraction failed; falling back to heuristic parser'
    );
  }

  const fallbackRaw = parseWithFallback(text, links);
  const { isResumeHint: _hint, ...candidateProfile } = fallbackRaw;
  const validatedFallback = ProfileSchema.parse(candidateProfile);

  return {
    profile: validatedFallback,
    parser: 'fallback',
    llmModel: null,
  };
}

