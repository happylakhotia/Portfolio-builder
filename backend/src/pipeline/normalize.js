import { SECTION_KEYS } from '../shared/schemas/portfolioPatch.js';
import { hasSectionContent } from '../shared/themes/_base.js';

function cleanStr(val) {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeUrl(raw) {
  const s = cleanStr(raw);
  if (!s) return null;
  if (/^(https?:\/\/|mailto:|tel:)/i.test(s)) return s;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(s)) {
    return `https://${s}`;
  }
  return s;
}

export function classifyLinkKind(url) {
  const lower = String(url ?? '').toLowerCase();
  if (lower.includes('github.com')) return 'github';
  if (lower.includes('linkedin.com')) return 'linkedin';
  if (lower.includes('leetcode.com')) return 'leetcode';
  return 'website';
}

function dedupeStringsCI(arr) {
  const seen = new Set();
  const out = [];
  for (const item of arr || []) {
    const cleaned = cleanStr(item);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(cleaned);
    }
  }
  return out;
}

/**
 * Normalizes a verified profile: trims strings, converts empties to null,
 * drops empty entries, deduplicates skills case-insensitively, adds `https://`
 * to bare domains, classifies link kinds, and computes section presence metadata.
 * @param {object} profile
 * @returns {{ profile: object, sectionsMeta: Record<string, boolean>, hiddenSections: string[] }}
 */
export function normalizeProfile(profile) {
  const rawLinks = Array.isArray(profile.contact?.links) ? profile.contact.links : [];
  const seenLinks = new Set();
  const links = [];

  for (const link of rawLinks) {
    const url = normalizeUrl(link?.url);
    if (!url) continue;
    const key = url.toLowerCase();
    if (seenLinks.has(key)) continue;
    seenLinks.add(key);
    const kind =
      link?.kind && ['github', 'linkedin', 'leetcode', 'website', 'other'].includes(link.kind) && link.kind !== 'other'
        ? link.kind
        : classifyLinkKind(url);
    links.push({
      label: cleanStr(link?.label) || kind.charAt(0).toUpperCase() + kind.slice(1),
      url,
      kind,
    });
  }

  const normalized = {
    name: cleanStr(profile.name) || 'Portfolio Owner',
    headline: cleanStr(profile.headline),
    about: cleanStr(profile.about),
    contact: {
      email: cleanStr(profile.contact?.email),
      phone: cleanStr(profile.contact?.phone),
      location: cleanStr(profile.contact?.location),
      links,
    },
    education: (profile.education || [])
      .filter((e) => cleanStr(e?.institution))
      .map((e) => ({
        institution: cleanStr(e.institution),
        degree: cleanStr(e.degree),
        field: cleanStr(e.field),
        startDate: cleanStr(e.startDate),
        endDate: cleanStr(e.endDate),
        grade: cleanStr(e.grade),
        highlights: dedupeStringsCI(e.highlights),
      })),
    experience: (profile.experience || [])
      .filter((e) => cleanStr(e?.organization) && cleanStr(e?.role))
      .map((e) => ({
        organization: cleanStr(e.organization),
        role: cleanStr(e.role),
        type: ['internship', 'full-time', 'part-time', 'other'].includes(e.type)
          ? e.type
          : 'other',
        location: cleanStr(e.location),
        startDate: cleanStr(e.startDate),
        endDate: cleanStr(e.endDate),
        highlights: dedupeStringsCI(e.highlights),
      })),
    projects: (profile.projects || [])
      .filter((p) => cleanStr(p?.name))
      .map((p) => ({
        name: cleanStr(p.name),
        description: cleanStr(p.description),
        techStack: dedupeStringsCI(p.techStack),
        link: normalizeUrl(p.link),
        repo: normalizeUrl(p.repo),
        highlights: dedupeStringsCI(p.highlights),
      })),
    skills: (profile.skills || [])
      .map((g) => ({
        category: cleanStr(g?.category) || 'Skills',
        items: dedupeStringsCI(g?.items),
      }))
      .filter((g) => g.items.length > 0),
    certifications: (profile.certifications || [])
      .filter((c) => cleanStr(c?.name))
      .map((c) => ({
        name: cleanStr(c.name),
        issuer: cleanStr(c.issuer),
        date: cleanStr(c.date),
        link: normalizeUrl(c.link),
      })),
    achievements: dedupeStringsCI(profile.achievements),
    positions: (profile.positions || [])
      .filter((p) => cleanStr(p?.title))
      .map((p) => ({
        title: cleanStr(p.title),
        organization: cleanStr(p.organization),
        startDate: cleanStr(p.startDate),
        endDate: cleanStr(p.endDate),
        highlights: dedupeStringsCI(p.highlights),
      })),
  };

  const sectionsMeta = {};
  const hiddenSections = [];
  for (const key of SECTION_KEYS) {
    const present = hasSectionContent(normalized, key);
    sectionsMeta[key] = present;
    if (!present) {
      hiddenSections.push(key);
    }
  }

  return {
    profile: normalized,
    sectionsMeta,
    hiddenSections,
  };
}

