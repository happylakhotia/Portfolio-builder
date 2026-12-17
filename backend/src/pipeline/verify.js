/**
 * Tokenizes a string into normalized lowercase alphanumeric words for fuzzy grounding checks.
 * @param {string} input
 * @returns {string[]}
 */
function tokenize(input) {
  return String(input ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((t) => t.length >= 2);
}

/**
 * Computes fraction of candidate tokens present in the source resume text (0..1).
 * @param {string} candidate
 * @param {Set<string>} textTokens
 * @param {string} lowerText
 * @returns {number}
 */
export function tokenOverlapRatio(candidate, textTokens, lowerText) {
  if (!candidate || typeof candidate !== 'string') return 1;
  const trimmed = candidate.trim().toLowerCase();
  if (!trimmed) return 1;
  if (lowerText.includes(trimmed)) return 1;

  const tokens = tokenize(trimmed);
  if (tokens.length === 0) return 1;

  let matched = 0;
  for (const token of tokens) {
    if (textTokens.has(token) || lowerText.includes(token)) {
      matched += 1;
    }
  }
  return matched / tokens.length;
}

function normalizeUrlForMatch(url) {
  return String(url ?? '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/+$/, '');
}

function isUrlGrounded(url, lowerText, linkUrlSet) {
  if (!url) return false;
  const norm = normalizeUrlForMatch(url);
  if (!norm) return false;
  if (lowerText.includes(norm)) return true;
  for (const linkUrl of linkUrlSet) {
    if (linkUrl.includes(norm) || norm.includes(linkUrl)) {
      return true;
    }
  }
  return false;
}

function isPhoneGrounded(phone, rawText) {
  if (!phone) return false;
  const targetDigits = phone.replace(/\D/g, '');
  if (targetDigits.length < 7) return false;
  const textDigits = rawText.replace(/\D/g, '');
  // Match full digits or last 10 digits (e.g., country code formatting variance)
  return (
    textDigits.includes(targetDigits) ||
    (targetDigits.length >= 10 && textDigits.includes(targetDigits.slice(-10)))
  );
}

/**
 * Grounding verification step (anti-hallucination):
 * - Drops unverified contact info (email, phone, URLs) not present in raw text or PDF link annotations.
 * - Keeps names, organizations, institutions, and project names, but flags those with < 0.6 token overlap
 *   in `meta.unverified` and `meta.warnings` so the editor can surface a "please verify" badge.
 * @param {object} profile
 * @param {string} rawText
 * @param {Array<{ url: string }>} [extractedLinks]
 * @returns {{ profile: object, unverified: string[], warnings: string[] }}
 */
export function verifyProfileGrounding(profile, rawText, extractedLinks = []) {
  const lowerText = String(rawText ?? '').toLowerCase();
  const textTokens = new Set(tokenize(rawText));
  const linkUrlSet = new Set(
    (extractedLinks || []).map((l) => normalizeUrlForMatch(l?.url)).filter(Boolean)
  );

  const verified = structuredClone(profile);
  const unverified = [];
  const warnings = [];

  // 1. Strict grounding on contact details: drop if unverified
  if (verified.contact?.email) {
    const emailLower = verified.contact.email.trim().toLowerCase();
    const emailInLinks = [...linkUrlSet].some((u) => u.includes(emailLower));
    if (!lowerText.includes(emailLower) && !emailInLinks) {
      verified.contact.email = null;
      warnings.push('Dropped unverified email address not found in resume.');
    }
  }

  if (verified.contact?.phone) {
    if (!isPhoneGrounded(verified.contact.phone, rawText)) {
      verified.contact.phone = null;
      warnings.push('Dropped unverified phone number not found in resume.');
    }
  }

  if (Array.isArray(verified.contact?.links)) {
    const beforeCount = verified.contact.links.length;
    verified.contact.links = verified.contact.links.filter((link) =>
      isUrlGrounded(link?.url, lowerText, linkUrlSet)
    );
    if (verified.contact.links.length < beforeCount) {
      warnings.push('Dropped one or more unverified contact links not present in resume.');
    }
  }

  // Drop unverified project / certification URLs
  if (Array.isArray(verified.projects)) {
    verified.projects = verified.projects.map((proj) => {
      const next = { ...proj };
      if (next.link && !isUrlGrounded(next.link, lowerText, linkUrlSet)) {
        next.link = null;
        warnings.push(`Dropped unverified link for project "${proj.name}".`);
      }
      if (next.repo && !isUrlGrounded(next.repo, lowerText, linkUrlSet)) {
        next.repo = null;
        warnings.push(`Dropped unverified repo URL for project "${proj.name}".`);
      }
      return next;
    });
  }

  if (Array.isArray(verified.certifications)) {
    verified.certifications = verified.certifications.map((cert) => {
      if (cert.link && !isUrlGrounded(cert.link, lowerText, linkUrlSet)) {
        warnings.push(`Dropped unverified link for certification "${cert.name}".`);
        return { ...cert, link: null };
      }
      return cert;
    });
  }

  // 2. Fuzzy token-overlap check (>= 0.6) on entity names
  if (tokenOverlapRatio(verified.name, textTokens, lowerText) < 0.6) {
    unverified.push('name');
    warnings.push('Candidate name could not be strongly verified against resume text.');
  }

  (verified.experience || []).forEach((exp, idx) => {
    if (tokenOverlapRatio(exp.organization, textTokens, lowerText) < 0.6) {
      unverified.push(`experience[${idx}].organization`);
      warnings.push(`Please verify organization "${exp.organization}".`);
    }
  });

  (verified.education || []).forEach((edu, idx) => {
    if (tokenOverlapRatio(edu.institution, textTokens, lowerText) < 0.6) {
      unverified.push(`education[${idx}].institution`);
      warnings.push(`Please verify institution "${edu.institution}".`);
    }
  });

  (verified.projects || []).forEach((proj, idx) => {
    if (tokenOverlapRatio(proj.name, textTokens, lowerText) < 0.6) {
      unverified.push(`projects[${idx}].name`);
      warnings.push(`Please verify project name "${proj.name}".`);
    }
  });

  return {
    profile: verified,
    unverified,
    warnings,
  };
}

