import { z } from 'zod';

const nullableString = (maxLen) =>
  z
    .string()
    .trim()
    .max(maxLen)
    .nullable()
    .optional()
    .transform((v) => (v === '' || v === undefined ? null : v));

const lenientNullableString = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((v) => (v === '' || v === undefined ? null : v));

const LinkKindEnum = z.enum(['github', 'linkedin', 'leetcode', 'website', 'other']);
const ExperienceTypeEnum = z.enum(['internship', 'full-time', 'part-time', 'other']);

/**
 * Lenient schema used to validate LLM and fallback parser output.
 * Only `name` is required; missing optional arrays/fields default cleanly.
 */
export const ProfileSchema = z.object({
  name: z.string().trim().min(1),
  headline: lenientNullableString,
  about: lenientNullableString,
  contact: z
    .object({
      email: lenientNullableString,
      phone: lenientNullableString,
      location: lenientNullableString,
      links: z
        .array(
          z.object({
            label: z.string().trim().default('Link'),
            url: z.string().trim().min(1),
            kind: LinkKindEnum.catch('other').default('other'),
          })
        )
        .default([]),
    })
    .default({ email: null, phone: null, location: null, links: [] }),
  education: z
    .array(
      z.object({
        institution: z.string().trim().min(1),
        degree: lenientNullableString,
        field: lenientNullableString,
        startDate: lenientNullableString,
        endDate: lenientNullableString,
        grade: lenientNullableString,
        highlights: z.array(z.string().trim()).default([]),
      })
    )
    .default([]),
  experience: z
    .array(
      z.object({
        organization: z.string().trim().min(1),
        role: z.string().trim().min(1),
        type: ExperienceTypeEnum.catch('other').default('other'),
        location: lenientNullableString,
        startDate: lenientNullableString,
        endDate: lenientNullableString,
        highlights: z.array(z.string().trim()).default([]),
      })
    )
    .default([]),
  projects: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        description: lenientNullableString,
        techStack: z.array(z.string().trim()).default([]),
        link: lenientNullableString,
        repo: lenientNullableString,
        highlights: z.array(z.string().trim()).default([]),
      })
    )
    .default([]),
  skills: z
    .array(
      z.object({
        category: z.string().trim().min(1).default('Skills'),
        items: z.array(z.string().trim()).default([]),
      })
    )
    .default([]),
  certifications: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        issuer: lenientNullableString,
        date: lenientNullableString,
        link: lenientNullableString,
      })
    )
    .default([]),
  achievements: z.array(z.string().trim()).default([]),
  positions: z
    .array(
      z.object({
        title: z.string().trim().min(1),
        organization: lenientNullableString,
        startDate: lenientNullableString,
        endDate: lenientNullableString,
        highlights: z.array(z.string().trim()).default([]),
      })
    )
    .default([]),
});

/**
 * Strict schema used for user edits (`PATCH /portfolios/:id`) with explicit max lengths.
 */
export const ProfileEditSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  headline: nullableString(200),
  about: nullableString(2000),
  contact: z
    .object({
      email: z
        .string()
        .trim()
        .email('Invalid email')
        .max(160)
        .nullable()
        .optional()
        .or(z.literal('').transform(() => null)),
      phone: nullableString(40),
      location: nullableString(120),
      links: z
        .array(
          z.object({
            label: z.string().trim().min(1).max(60),
            url: z.string().trim().url('Invalid URL').max(300),
            kind: LinkKindEnum.default('other'),
          })
        )
        .max(12)
        .default([]),
    })
    .default({ email: null, phone: null, location: null, links: [] }),
  education: z
    .array(
      z.object({
        institution: z.string().trim().min(1).max(160),
        degree: nullableString(160),
        field: nullableString(160),
        startDate: nullableString(40),
        endDate: nullableString(40),
        grade: nullableString(40),
        highlights: z.array(z.string().trim().max(300)).max(10).default([]),
      })
    )
    .max(12)
    .default([]),
  experience: z
    .array(
      z.object({
        organization: z.string().trim().min(1).max(160),
        role: z.string().trim().min(1).max(160),
        type: ExperienceTypeEnum.default('other'),
        location: nullableString(120),
        startDate: nullableString(40),
        endDate: nullableString(40),
        highlights: z.array(z.string().trim().max(400)).max(12).default([]),
      })
    )
    .max(20)
    .default([]),
  projects: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(160),
        description: nullableString(600),
        techStack: z.array(z.string().trim().max(50)).max(20).default([]),
        link: nullableString(300),
        repo: nullableString(300),
        highlights: z.array(z.string().trim().max(400)).max(10).default([]),
      })
    )
    .max(20)
    .default([]),
  skills: z
    .array(
      z.object({
        category: z.string().trim().min(1).max(80),
        items: z.array(z.string().trim().min(1).max(60)).max(40).default([]),
      })
    )
    .max(15)
    .default([]),
  certifications: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(180),
        issuer: nullableString(140),
        date: nullableString(40),
        link: nullableString(300),
      })
    )
    .max(20)
    .default([]),
  achievements: z.array(z.string().trim().min(1).max(300)).max(25).default([]),
  positions: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(160),
        organization: nullableString(160),
        startDate: nullableString(40),
        endDate: nullableString(40),
        highlights: z.array(z.string().trim().max(300)).max(10).default([]),
      })
    )
    .max(15)
    .default([]),
});

