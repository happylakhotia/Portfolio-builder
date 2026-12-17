import { env } from '../config/env.js';
import { extractProfileWithGemini } from './gemini.js';
import { parseWithFallback } from '../pipeline/fallbackParser.js';

/**
 * LLM provider abstraction. Returns structured profile output from Gemini,
 * a deterministic mock when `LLM_MOCK=true`, or `null` when no API key is configured.
 * @param {string} text
 * @param {Array<{ url: string, anchorText: string, page: number }>} links
 * @returns {Promise<{ isResume: boolean, profile?: object, model: string } | null>}
 */
export async function extractProfile(text, links = []) {
  if (env.LLM_MOCK || process.env.LLM_MOCK === 'true') {
    if (/invoice\s+number|total\s+amount\s+due|not\s+a\s+resume/i.test(text)) {
      return { isResume: false, model: 'mock-gemini' };
    }
    const profile = parseWithFallback(text, links);
    return {
      isResume: true,
      profile,
      model: 'mock-gemini',
    };
  }

  if (!env.GEMINI_API_KEY) {
    return null;
  }

  const result = await extractProfileWithGemini(text, links);
  return {
    ...result,
    model: env.GEMINI_MODEL,
  };
}

