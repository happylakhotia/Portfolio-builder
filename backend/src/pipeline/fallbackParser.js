const SECTION_HEADING_PATTERNS = [
  { key: 'summary', regex: /^(?:summary|objective|about(?:\s+me)?|profile)$/i },
  {
    key: 'experience',
    regex: /^(?:work\s+experience|experience|internships?|employment(?:\s+history)?)$/i,
  },
  { key: 'projects', regex: /^(?:projects?|key\s+projects|personal\s+projects)$/i },
  {
    key: 'skills',
    regex: /^(?:technical\s+skills|skills|core\s+competencies|tech\s+stack)$/i,
  },
  { key: 'education', regex: /^(?:education|academic\s+background|qualifications)$/i },
  {
    key: 'certifications',
    regex: /^(?:certifications?|licenses?\s*(?:&|and)?\s*certifications?)$/i,
  },
  { key: 'achievements', regex: /^(?:achievements?|awards?|honors?\s*(?:&|and)?\s*awards?)$/i },
  {
    key: 'positions',
    regex: /^(?:positions?\s+of\s+responsibility|leadership|extra[\s-]?curriculars?)$/i,
  },
];

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PHONE_REGEX = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}/g;
const URL_REGEX = /(?:https?:\/\/|www\.)[^\s<>()]+/gi;
const DATE_RANGE_REGEX =
  /((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{4})\s*(?:[-–—]|to)\s*((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{4}|Present|Current)/i;

function classifyLinkKind(url) {
  const lower = url.toLowerCase();
  if (lower.includes('github.com')) return 'github';
  if (lower.includes('linkedin.com')) return 'linkedin';
  if (lower.includes('leetcode.com')) return 'leetcode';
  return 'website';
}

function labelForLink(kind, url, anchorText) {
  if (anchorText && anchorText.length <= 32 && !anchorText.includes('http')) {
    return anchorText;
  }
  if (kind === 'github') return 'GitHub';
  if (kind === 'linkedin') return 'LinkedIn';
  if (kind === 'leetcode') return 'LeetCode';
  try {
    return new URL(url.startsWith('http') ? url : `https://${url}`).hostname.replace(/^www\./, '');
  } catch {
    return 'Website';
  }
}

function detectHeadingKey(line) {
  const cleaned = line.replace(/[:\-|]+$/g, '').trim();
  if (!cleaned || cleaned.length > 48) return null;
  for (const entry of SECTION_HEADING_PATTERNS) {
    if (entry.regex.test(cleaned)) return entry.key;
  }
  return null;
}

function isLikelyResumeText(text) {
  const sectionHits = SECTION_HEADING_PATTERNS.filter((entry) =>
    text.split('\n').some((line) => entry.regex.test(line.replace(/[:\-|]+$/g, '').trim()))
  ).length;
  const hasEmail = EMAIL_REGEX.test(text);
  EMAIL_REGEX.lastIndex = 0;
  return sectionHits >= 1 || hasEmail;
}

function splitSections(lines) {
  const headerLines = [];
  const sections = {
    summary: [],
    experience: [],
    projects: [],
    skills: [],
    education: [],
    certifications: [],
    achievements: [],
    positions: [],
  };

  let current = null;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const heading = detectHeadingKey(line);
    if (heading) {
      current = heading;
      continue;
    }
    if (!current) {
      headerLines.push(line);
    } else {
      sections[current].push(line);
    }
  }

  return { headerLines, sections };
}

function parseSkillsLines(lines) {
  const groups = [];
  for (const line of lines) {
    const clean = line.replace(/^[-*]\s*/, '').trim();
    if (!clean) continue;
    const colonIdx = clean.indexOf(':');
    if (colonIdx > 0 && colonIdx < 32) {
      const category = clean.slice(0, colonIdx).trim();
      const items = clean
        .slice(colonIdx + 1)
        .split(/[,|•·]/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (items.length) groups.push({ category, items });
    } else {
      const items = clean
        .split(/[,|•·]/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (items.length) {
        const existing = groups.find((g) => g.category === 'Technical Skills');
        if (existing) existing.items.push(...items);
        else groups.push({ category: 'Technical Skills', items });
      }
    }
  }
  return groups;
}

function parseExperienceLines(lines) {
  const entries = [];
  let current = null;

  for (const line of lines) {
    const isBullet = /^[-*•]/.test(line);
    const clean = line.replace(/^[-*•]\s*/, '').trim();
    if (!clean) continue;

    if (isBullet && current) {
      current.highlights.push(clean);
      continue;
    }

    const dateMatch = clean.match(DATE_RANGE_REGEX);
    const withoutDate = dateMatch ? clean.replace(DATE_RANGE_REGEX, '').trim() : clean;
    const parts = withoutDate.split(/\s*[|@–—-]\s*|\s+at\s+/i).filter(Boolean);

    if (parts.length >= 2 || dateMatch || !current) {
      current = {
        role: parts[0] || clean,
        organization: parts[1] || parts[0] || 'Organization',
        type: /intern/i.test(clean) ? 'internship' : 'full-time',
        location: null,
        startDate: dateMatch ? dateMatch[1].trim() : null,
        endDate: dateMatch ? dateMatch[2].trim() : null,
        highlights: [],
      };
      entries.push(current);
    } else {
      current.highlights.push(clean);
    }
  }

  return entries;
}

function parseEducationLines(lines) {
  const entries = [];
  let current = null;

  for (const line of lines) {
    const isBullet = /^[-*•]/.test(line);
    const clean = line.replace(/^[-*•]\s*/, '').trim();
    if (!clean) continue;

    if (isBullet && current) {
      current.highlights.push(clean);
      continue;
    }

    const dateMatch = clean.match(DATE_RANGE_REGEX);
    const withoutDate = dateMatch ? clean.replace(DATE_RANGE_REGEX, '').trim() : clean;
    const parts = withoutDate.split(/\s*[|–—-]\s*/).filter(Boolean);

    if (
      !current ||
      /university|institute|college|school|iit|nit|b\.?tech|m\.?tech|b\.?sc|bachelor|master/i.test(
        clean
      )
    ) {
      current = {
        institution: parts[0] || clean,
        degree: parts[1] || null,
        field: parts[2] || null,
        startDate: dateMatch ? dateMatch[1].trim() : null,
        endDate: dateMatch ? dateMatch[2].trim() : null,
        grade: null,
        highlights: [],
      };
      const gpaMatch = clean.match(/(?:CGPA|GPA)\s*:?\s*[\d.]+\s*(?:\/\s*[\d.]+)?/i);
      if (gpaMatch) current.grade = gpaMatch[0];
      entries.push(current);
    } else {
      if (!current.degree) current.degree = clean;
      else current.highlights.push(clean);
    }
  }

  return entries;
}

function parseProjectLines(lines, extractedLinks) {
  const entries = [];
  let current = null;

  for (const line of lines) {
    const isBullet = /^[-*•]/.test(line);
    const clean = line.replace(/^[-*•]\s*/, '').trim();
    if (!clean) continue;

    if (isBullet && current) {
      current.highlights.push(clean);
      continue;
    }

    const parts = clean.split(/\s*[|—–]\s*/).filter(Boolean);
    const name = parts[0] || clean;
    const techPart = parts[1] || '';
    const techStack = techPart
      ? techPart
          .split(/[,/]/)
          .map((t) => t.trim())
          .filter((t) => t.length > 0 && t.length <= 32)
      : [];

    const matchedLink = extractedLinks.find(
      (l) =>
        l.anchorText &&
        (name.toLowerCase().includes(l.anchorText.toLowerCase()) ||
          l.anchorText.toLowerCase().includes(name.toLowerCase()))
    );

    const url = matchedLink?.url || null;
    current = {
      name,
      description: parts.slice(2).join(' — ') || null,
      techStack,
      link: url && !url.toLowerCase().includes('github.com') ? url : null,
      repo: url && url.toLowerCase().includes('github.com') ? url : null,
      highlights: [],
    };
    entries.push(current);
  }

  return entries;
}

function parsePositionsLines(lines) {
  const entries = [];
  let current = null;

  for (const line of lines) {
    const isBullet = /^[-*•]/.test(line);
    const clean = line.replace(/^[-*•]\s*/, '').trim();
    if (!clean) continue;

    if (isBullet && current) {
      current.highlights.push(clean);
      continue;
    }

    const dateMatch = clean.match(DATE_RANGE_REGEX);
    const withoutDate = dateMatch ? clean.replace(DATE_RANGE_REGEX, '').trim() : clean;
    const parts = withoutDate.split(/\s*[|@–—-]\s*/).filter(Boolean);
    current = {
      title: parts[0] || clean,
      organization: parts[1] || null,
      startDate: dateMatch ? dateMatch[1].trim() : null,
      endDate: dateMatch ? dateMatch[2].trim() : null,
      highlights: [],
    };
    entries.push(current);
  }

  return entries;
}

function parseCertificationsLines(lines) {
  return lines
    .map((l) => l.replace(/^[-*•]\s*/, '').trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split(/\s*[|–—-]\s*/).filter(Boolean);
      return {
        name: parts[0] || line,
        issuer: parts[1] || null,
        date: parts[2] || null,
        link: null,
      };
    });
}

/**
 * Heuristic heading-based fallback parser used when Gemini is unconfigured or unavailable.
 * Extracts contact info, hyperlinks, and standard resume sections directly from text.
 * @param {string} text
 * @param {Array<{ url: string, anchorText: string, page: number }>} [extractedLinks]
 * @returns {object}
 */
export function parseWithFallback(text, extractedLinks = []) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const { headerLines, sections } = splitSections(lines);

  // Extract email & phone
  const emails = text.match(EMAIL_REGEX) || [];
  const email = emails[0] || null;

  const phoneCandidates = (text.match(PHONE_REGEX) || []).filter((p) => {
    const digits = p.replace(/\D/g, '');
    return digits.length >= 10 && digits.length <= 15;
  });
  const phone = phoneCandidates[0]?.trim() || null;

  // Merge URLs from plain text and PDF link annotations
  const textUrls = (text.match(URL_REGEX) || []).map((u) => ({
    url: u.replace(/[.,;)]+$/, ''),
    anchorText: '',
  }));

  const combinedUrls = [...extractedLinks, ...textUrls];
  const seenUrls = new Set();
  const contactLinks = [];
  for (const item of combinedUrls) {
    if (!item?.url) continue;
    const normalizedUrl = item.url.startsWith('http') ? item.url : `https://${item.url}`;
    if (normalizedUrl.startsWith('mailto:') || normalizedUrl.startsWith('tel:')) continue;
    const key = normalizedUrl.toLowerCase();
    if (seenUrls.has(key)) continue;
    seenUrls.add(key);
    const kind = classifyLinkKind(normalizedUrl);
    contactLinks.push({
      label: labelForLink(kind, normalizedUrl, item.anchorText),
      url: normalizedUrl,
      kind,
    });
  }

  // Determine candidate name from top header lines
  const nameLine =
    headerLines.find(
      (l) =>
        !l.includes('@') &&
        !URL_REGEX.test(l) &&
        l.replace(/\D/g, '').length < 7 &&
        l.split(/\s+/).length <= 5
    ) ||
    headerLines[0] ||
    'Portfolio Owner';

  URL_REGEX.lastIndex = 0;

  const headlineCandidate = headerLines.find(
    (l) =>
      l !== nameLine &&
      !l.includes('@') &&
      !l.toLowerCase().includes('http') &&
      l.replace(/\D/g, '').length < 7 &&
      l.length <= 90
  );

  const about =
    sections.summary.length > 0
      ? sections.summary.join(' ')
      : headlineCandidate
      ? null
      : null;

  return {
    isResumeHint: isLikelyResumeText(text),
    name: nameLine,
    headline: headlineCandidate || null,
    about,
    contact: {
      email,
      phone,
      location: null,
      links: contactLinks,
    },
    education: parseEducationLines(sections.education),
    experience: parseExperienceLines(sections.experience),
    projects: parseProjectLines(sections.projects, extractedLinks),
    skills: parseSkillsLines(sections.skills),
    certifications: parseCertificationsLines(sections.certifications),
    achievements: sections.achievements
      .map((l) => l.replace(/^[-*•]\s*/, '').trim())
      .filter(Boolean),
    positions: parsePositionsLines(sections.positions),
  };
}

