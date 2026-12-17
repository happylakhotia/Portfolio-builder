import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { extractPdfContent } from '../../src/pipeline/extract.js';
import { parseWithFallback } from '../../src/pipeline/fallbackParser.js';
import { verifyProfileGrounding } from '../../src/pipeline/verify.js';
import { normalizeProfile } from '../../src/pipeline/normalize.js';
import { ERROR_CODES } from '../../src/shared/schemas/errors.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fixturesDir = path.resolve(__dirname, '../fixtures');

describe('extractPdfContent', () => {
  it('extracts reading-order text and link annotations from fresher resume', async () => {
    const buf = fs.readFileSync(path.join(fixturesDir, 'fresher-resume.pdf'));
    const res = await extractPdfContent(buf);

    expect(res.pageCount).toBe(1);
    expect(res.text).toContain('AARAV MEHTA');
    expect(res.text).toContain('CodeSync');
    expect(res.links.some((l) => l.url === 'https://github.com/aarav-mehta-synthetic')).toBe(true);
    expect(res.links.some((l) => l.url === 'https://linkedin.com/in/aarav-mehta-synthetic')).toBe(
      true
    );
  });

  it('extracts text and GitHub annotation from two-column resume', async () => {
    const buf = fs.readFileSync(path.join(fixturesDir, 'two-column-resume.pdf'));
    const res = await extractPdfContent(buf);

    expect(res.text).toContain('PRIYA NAIR');
    expect(res.links.some((l) => l.url === 'https://github.com/priyanair-dev')).toBe(true);
  });

  it('throws NO_EXTRACTABLE_TEXT for image-only/empty PDF', async () => {
    const buf = fs.readFileSync(path.join(fixturesDir, 'image-only.pdf'));
    await expect(extractPdfContent(buf)).rejects.toMatchObject({
      code: ERROR_CODES.NO_EXTRACTABLE_TEXT,
    });
  });

  it('throws PDF_PARSE_FAILED for non-PDF content', async () => {
    const buf = fs.readFileSync(path.join(fixturesDir, 'not-a-pdf.pdf'));
    await expect(extractPdfContent(buf)).rejects.toMatchObject({
      code: ERROR_CODES.PDF_PARSE_FAILED,
    });
  });
});

describe('parseWithFallback', () => {
  it('splits headings, extracts contact info, and merges PDF link annotations', async () => {
    const buf = fs.readFileSync(path.join(fixturesDir, 'fresher-resume.pdf'));
    const { text, links } = await extractPdfContent(buf);
    const parsed = parseWithFallback(text, links);

    expect(parsed.name).toBe('AARAV MEHTA');
    expect(parsed.contact.email).toBe('aarav.mehta@example.edu');
    expect(parsed.contact.links.some((l) => l.kind === 'github')).toBe(true);
    expect(parsed.projects.length).toBeGreaterThanOrEqual(2);
    expect(parsed.skills.length).toBeGreaterThanOrEqual(1);
    expect(parsed.positions.length).toBeGreaterThanOrEqual(1);
    expect(parsed.achievements.length).toBeGreaterThanOrEqual(1);
  });
});

describe('verifyProfileGrounding', () => {
  it('drops unverified contact info and flags low-overlap entities in meta.unverified', () => {
    const rawText =
      'Aarav Mehta\nSoftware Engineer at CloudPulse Inc.\nIIT Roorkee\naarav@example.com';
    const links = [{ url: 'https://github.com/aarav' }];

    const candidate = {
      name: 'Aarav Mehta',
      headline: 'Software Engineer',
      about: null,
      contact: {
        email: 'hallucinated@fake.org',
        phone: '+91 99999 00000',
        location: null,
        links: [
          { label: 'GitHub', url: 'https://github.com/aarav', kind: 'github' },
          { label: 'Secret', url: 'https://invented-site.example.com', kind: 'website' },
        ],
      },
      education: [{ institution: 'IIT Roorkee', highlights: [] }],
      experience: [
        { organization: 'CloudPulse Inc', role: 'Engineer', type: 'full-time', highlights: [] },
        { organization: 'Imaginary Corp', role: 'Intern', type: 'internship', highlights: [] },
      ],
      projects: [{ name: 'MadeUp SuperApp', techStack: [], highlights: [] }],
      skills: [],
      certifications: [],
      achievements: [],
      positions: [],
    };

    const { profile, unverified, warnings } = verifyProfileGrounding(candidate, rawText, links);

    expect(profile.contact.email).toBeNull();
    expect(profile.contact.phone).toBeNull();
    expect(profile.contact.links).toHaveLength(1);
    expect(profile.contact.links[0].url).toBe('https://github.com/aarav');
    expect(unverified).toContain('experience[1].organization');
    expect(unverified).toContain('projects[0].name');
    expect(unverified).not.toContain('name');
    expect(warnings.length).toBeGreaterThan(0);
  });
});

describe('normalizeProfile', () => {
  it('trims strings, dedupes skills case-insensitively, prepends https://, and hides empty sections', () => {
    const input = {
      name: '  Rohan Kapoor  ',
      headline: '   ',
      about: 'Staff Engineer',
      contact: {
        email: 'rohan@example.com',
        phone: '',
        location: '  Bengaluru ',
        links: [{ label: 'GitHub', url: 'github.com/rohan', kind: 'other' }],
      },
      education: [],
      experience: [
        {
          organization: 'CloudPulse',
          role: 'Staff Engineer',
          type: 'full-time',
          location: '',
          startDate: '2022',
          endDate: 'Present',
          highlights: [' Scaled telemetry ', 'scaled telemetry'],
        },
      ],
      projects: [],
      skills: [
        { category: 'Backend', items: ['Node.js', 'node.js', 'PostgreSQL', ''] },
        { category: 'EmptyGroup', items: ['  '] },
      ],
      certifications: [],
      achievements: [],
      positions: [],
    };

    const { profile, sectionsMeta, hiddenSections } = normalizeProfile(input);

    expect(profile.name).toBe('Rohan Kapoor');
    expect(profile.headline).toBeNull();
    expect(profile.contact.phone).toBeNull();
    expect(profile.contact.links[0].url).toBe('https://github.com/rohan');
    expect(profile.contact.links[0].kind).toBe('github');
    expect(profile.skills).toHaveLength(1);
    expect(profile.skills[0].items).toEqual(['Node.js', 'PostgreSQL']);
    expect(sectionsMeta.projects).toBe(false);
    expect(sectionsMeta.experience).toBe(true);
    expect(hiddenSections).toContain('projects');
    expect(hiddenSections).not.toContain('experience');
  });
});

