import { GoogleGenAI, Type } from '@google/genai';
import { env } from '../config/env.js';
import { buildExtractProfilePrompt } from './prompts/extractProfile.js';

const nullableStringSchema = { type: Type.STRING, nullable: true };

const GeminiResponseSchema = {
  type: Type.OBJECT,
  properties: {
    isResume: { type: Type.BOOLEAN },
    profile: {
      type: Type.OBJECT,
      nullable: true,
      properties: {
        name: { type: Type.STRING },
        headline: nullableStringSchema,
        about: nullableStringSchema,
        contact: {
          type: Type.OBJECT,
          properties: {
            email: nullableStringSchema,
            phone: nullableStringSchema,
            location: nullableStringSchema,
            links: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  url: { type: Type.STRING },
                  kind: {
                    type: Type.STRING,
                    enum: ['github', 'linkedin', 'leetcode', 'website', 'other'],
                  },
                },
                required: ['label', 'url', 'kind'],
              },
            },
          },
        },
        education: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              institution: { type: Type.STRING },
              degree: nullableStringSchema,
              field: nullableStringSchema,
              startDate: nullableStringSchema,
              endDate: nullableStringSchema,
              grade: nullableStringSchema,
              highlights: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['institution'],
          },
        },
        experience: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              organization: { type: Type.STRING },
              role: { type: Type.STRING },
              type: {
                type: Type.STRING,
                enum: ['internship', 'full-time', 'part-time', 'other'],
              },
              location: nullableStringSchema,
              startDate: nullableStringSchema,
              endDate: nullableStringSchema,
              highlights: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['organization', 'role'],
          },
        },
        projects: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              description: nullableStringSchema,
              techStack: { type: Type.ARRAY, items: { type: Type.STRING } },
              link: nullableStringSchema,
              repo: nullableStringSchema,
              highlights: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['name'],
          },
        },
        skills: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              category: { type: Type.STRING },
              items: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['category', 'items'],
          },
        },
        certifications: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              issuer: nullableStringSchema,
              date: nullableStringSchema,
              link: nullableStringSchema,
            },
            required: ['name'],
          },
        },
        achievements: { type: Type.ARRAY, items: { type: Type.STRING } },
        positions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              organization: nullableStringSchema,
              startDate: nullableStringSchema,
              endDate: nullableStringSchema,
              highlights: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['title'],
          },
        },
      },
    },
  },
  required: ['isResume'],
};

function withTimeout(promise, ms) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`LLM request timed out after ${ms}ms`)), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

/**
 * Calls Google Gemini with structured JSON output, enforcing timeout and 1 retry on failure.
 * @param {string} text
 * @param {Array<{ url: string, anchorText: string, page: number }>} links
 * @returns {Promise<{ isResume: boolean, profile?: object }>}
 */
export async function extractProfileWithGemini(text, links = []) {
  const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  const { systemInstruction, userPrompt } = buildExtractProfilePrompt(text, links);

  let lastError;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: env.GEMINI_MODEL,
          contents: userPrompt,
          config: {
            systemInstruction,
            temperature: 0.1,
            responseMimeType: 'application/json',
            responseSchema: GeminiResponseSchema,
          },
        }),
        env.LLM_TIMEOUT_MS
      );

      const raw = response?.text;
      if (!raw) {
        throw new Error('Empty response from Gemini');
      }
      return JSON.parse(raw);
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError;
}

