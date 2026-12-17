import { z } from 'zod';
import { ProfileEditSchema } from './profile.js';

export const SECTION_KEYS = Object.freeze([
  'about',
  'experience',
  'projects',
  'skills',
  'education',
  'positions',
  'certifications',
  'achievements',
  'contact',
]);

export const THEME_KEYS = Object.freeze(['minimal', 'developer', 'editorial']);

export const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/;

export const PortfolioPatchSchema = z
  .object({
    data: ProfileEditSchema.optional(),
    theme: z.enum(['minimal', 'developer', 'editorial']).optional(),
    accent_color: z
      .string()
      .trim()
      .regex(/^#[0-9a-fA-F]{6}$/, 'Accent color must be a 6-digit hex color')
      .optional(),
    section_order: z.array(z.enum(SECTION_KEYS)).min(1).max(12).optional(),
    hidden_sections: z.array(z.enum(SECTION_KEYS)).max(12).optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const PublishSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      SLUG_REGEX,
      'Slug must be 3-40 lowercase letters, numbers, or hyphens and cannot start or end with a hyphen'
    ),
});

