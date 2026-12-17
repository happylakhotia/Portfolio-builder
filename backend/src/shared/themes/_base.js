import { SECTION_KEYS } from '../schemas/portfolioPatch.js';

/**
 * Escapes HTML special characters to prevent XSS when interpolating user data.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Validates that a URL uses an allowed safe protocol (`http:`, `https:`, `mailto:`, `tel:`).
 * Returns null for unsafe or malformed URLs so dangerous protocols like `javascript:` are blocked.
 * @param {unknown} rawUrl
 * @returns {string|null}
 */
export function safeUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (['http:', 'https:', 'mailto:', 'tel:'].includes(parsed.protocol)) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Sanitizes a 6-digit hex color to safely inject into CSS variables.
 * @param {unknown} color
 * @param {string} [fallback]
 * @returns {string}
 */
export function safeHexColor(color, fallback = '#4f46e5') {
  if (typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color.trim())) {
    return color.trim();
  }
  return fallback;
}

const SECTION_LABELS = Object.freeze({
  about: 'About',
  experience: 'Experience',
  projects: 'Projects',
  skills: 'Skills',
  education: 'Education',
  positions: 'Positions',
  certifications: 'Certifications',
  achievements: 'Achievements',
  contact: 'Contact',
});

/**
 * Checks whether a given section actually has non-empty content to render.
 * @param {object} profile
 * @param {string} key
 * @returns {boolean}
 */
export function hasSectionContent(profile, key) {
  if (!profile) return false;
  switch (key) {
    case 'about':
      return Boolean(profile.about && profile.about.trim());
    case 'experience':
      return Array.isArray(profile.experience) && profile.experience.length > 0;
    case 'projects':
      return Array.isArray(profile.projects) && profile.projects.length > 0;
    case 'skills':
      return (
        Array.isArray(profile.skills) &&
        profile.skills.some((group) => Array.isArray(group.items) && group.items.length > 0)
      );
    case 'education':
      return Array.isArray(profile.education) && profile.education.length > 0;
    case 'positions':
      return Array.isArray(profile.positions) && profile.positions.length > 0;
    case 'certifications':
      return Array.isArray(profile.certifications) && profile.certifications.length > 0;
    case 'achievements':
      return Array.isArray(profile.achievements) && profile.achievements.length > 0;
    case 'contact': {
      const c = profile.contact;
      if (!c) return false;
      const validLinks = (c.links || []).filter((l) => safeUrl(l.url));
      return Boolean(c.email || c.phone || c.location || validLinks.length > 0);
    }
    default:
      return false;
  }
}

/**
 * Computes the ordered list of non-empty, non-hidden sections to render.
 * @param {object} profile
 * @param {object} [options]
 * @returns {Array<{ key: string, label: string }>}
 */
export function getVisibleSections(profile, options = {}) {
  const order = Array.isArray(options.section_order) && options.section_order.length
    ? options.section_order
    : Array.isArray(options.sectionOrder) && options.sectionOrder.length
    ? options.sectionOrder
    : SECTION_KEYS;

  const hidden = new Set(
    Array.isArray(options.hidden_sections)
      ? options.hidden_sections
      : Array.isArray(options.hiddenSections)
      ? options.hiddenSections
      : []
  );

  // Include any populated sections not explicitly listed in order at the end (unless hidden)
  const seen = new Set();
  const mergedOrder = [];
  for (const k of [...order, ...SECTION_KEYS]) {
    if (!seen.has(k) && SECTION_LABELS[k]) {
      seen.add(k);
      mergedOrder.push(k);
    }
  }

  return mergedOrder
    .filter((key) => !hidden.has(key) && hasSectionContent(profile, key))
    .map((key) => ({ key, label: SECTION_LABELS[key] }));
}

/**
 * Renders the HTML <head> with SEO meta tags, Open Graph, Twitter cards, JSON-LD Person schema, and inline styles.
 * @param {object} params
 * @param {object} params.profile
 * @param {string} [params.title]
 * @param {string} [params.description]
 * @param {string} [params.canonicalUrl]
 * @param {string} params.styles
 * @param {string} [params.fontsHref]
 * @returns {string}
 */
export function renderHead({ profile, title, description, canonicalUrl, styles, fontsHref }) {
  const pageTitle = title || `${profile.name}${profile.headline ? ` — ${profile.headline}` : ''}`;
  const pageDesc =
    description ||
    profile.about ||
    profile.headline ||
    `${profile.name}'s personal portfolio generated with Portfolify.`;

  const sameAs = (profile.contact?.links || [])
    .map((l) => safeUrl(l.url))
    .filter(Boolean);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    ...(profile.headline ? { jobTitle: profile.headline } : {}),
    ...(profile.about ? { description: profile.about } : {}),
    ...(canonicalUrl ? { url: canonicalUrl } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };

  // Prevent closing </script> injection inside JSON-LD
  const safeJsonLd = JSON.stringify(jsonLd).replace(/</g, '\\u003c');

  return `<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(pageDesc)}" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escapeHtml(pageTitle)}" />
  <meta property="og:description" content="${escapeHtml(pageDesc)}" />
  ${canonicalUrl ? `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />\n  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />` : ''}
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(pageTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(pageDesc)}" />
  ${fontsHref ? `<link rel="stylesheet" href="${escapeHtml(fontsHref)}" />` : ''}
  <script type="application/ld+json">${safeJsonLd}</script>
  <style>${styles}</style>
</head>`;
}

/**
 * Formats a date range safely.
 * @param {string|null|undefined} start
 * @param {string|null|undefined} end
 * @returns {string}
 */
export function formatDateRange(start, end) {
  if (start && end) return `${start} — ${end}`;
  if (start) return `${start} — Present`;
  if (end) return end;
  return '';
}

/**
 * Renders sticky navigation with only the sections actually present in the portfolio.
 * @param {object} profile
 * @param {Array<{ key: string, label: string }>} sections
 * @returns {string}
 */
export function renderStickyNav(profile, sections) {
  const navLinks = sections
    .map((s) => `<a href="#${escapeHtml(s.key)}">${escapeHtml(s.label)}</a>`)
    .join('');

  return `<header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="#top">${escapeHtml(profile.name)}</a>
      <nav aria-label="Portfolio sections" class="nav-links">${navLinks}</nav>
    </div>
  </header>`;
}

/**
 * Renders common accessible section body markup using semantic HTML.
 * Themes style these semantic classes differently via CSS.
 * @param {object} profile
 * @param {string} key
 * @returns {string}
 */
export function renderSectionContent(profile, key) {
  switch (key) {
    case 'about':
      return `<section id="about" class="section">
        <div class="section-head"><h2 class="section-title">About</h2></div>
        <p class="prose">${escapeHtml(profile.about)}</p>
      </section>`;

    case 'experience':
      return `<section id="experience" class="section">
        <div class="section-head"><h2 class="section-title">Experience</h2></div>
        <div class="timeline">
          ${profile.experience
            .map((exp) => {
              const dates = formatDateRange(exp.startDate, exp.endDate);
              const metaParts = [exp.organization, exp.location, exp.type !== 'other' ? exp.type : null]
                .filter(Boolean)
                .map(escapeHtml)
                .join(' · ');
              return `<article class="card timeline-item">
                <div class="item-top">
                  <div>
                    <h3 class="item-title">${escapeHtml(exp.role)}</h3>
                    <p class="item-sub">${metaParts}</p>
                  </div>
                  ${dates ? `<span class="mono-meta">${escapeHtml(dates)}</span>` : ''}
                </div>
                ${
                  exp.highlights?.length
                    ? `<ul class="bullets">${exp.highlights
                        .map((h) => `<li>${escapeHtml(h)}</li>`)
                        .join('')}</ul>`
                    : ''
                }
              </article>`;
            })
            .join('')}
        </div>
      </section>`;

    case 'projects':
      return `<section id="projects" class="section">
        <div class="section-head"><h2 class="section-title">Projects</h2></div>
        <div class="grid-2">
          ${profile.projects
            .map((proj) => {
              const live = safeUrl(proj.link);
              const repo = safeUrl(proj.repo);
              return `<article class="card project-card">
                <div>
                  <h3 class="item-title">${escapeHtml(proj.name)}</h3>
                  ${proj.description ? `<p class="item-body">${escapeHtml(proj.description)}</p>` : ''}
                  ${
                    proj.highlights?.length
                      ? `<ul class="bullets">${proj.highlights
                          .map((h) => `<li>${escapeHtml(h)}</li>`)
                          .join('')}</ul>`
                      : ''
                  }
                </div>
                <div>
                  ${
                    proj.techStack?.length
                      ? `<div class="chips">${proj.techStack
                          .map((t) => `<span class="chip">${escapeHtml(t)}</span>`)
                          .join('')}</div>`
                      : ''
                  }
                  ${
                    live || repo
                      ? `<div class="card-actions">
                          ${
                            live
                              ? `<a href="${escapeHtml(live)}" target="_blank" rel="noopener noreferrer" class="action-link">Live Demo ↗</a>`
                              : ''
                          }
                          ${
                            repo
                              ? `<a href="${escapeHtml(repo)}" target="_blank" rel="noopener noreferrer" class="action-link secondary">Source ↗</a>`
                              : ''
                          }
                        </div>`
                      : ''
                  }
                </div>
              </article>`;
            })
            .join('')}
        </div>
      </section>`;

    case 'skills':
      return `<section id="skills" class="section">
        <div class="section-head"><h2 class="section-title">Skills</h2></div>
        <div class="grid-3">
          ${profile.skills
            .filter((g) => g.items?.length)
            .map(
              (group) => `<article class="card">
                <h3 class="item-title">${escapeHtml(group.category)}</h3>
                <div class="chips">${group.items
                  .map((s) => `<span class="chip">${escapeHtml(s)}</span>`)
                  .join('')}</div>
              </article>`
            )
            .join('')}
        </div>
      </section>`;

    case 'education':
      return `<section id="education" class="section">
        <div class="section-head"><h2 class="section-title">Education</h2></div>
        <div class="stack">
          ${profile.education
            .map((edu) => {
              const dates = formatDateRange(edu.startDate, edu.endDate);
              const title = [edu.degree, edu.field].filter(Boolean).join(' · ') || edu.institution;
              return `<article class="card">
                <div class="item-top">
                  <div>
                    <h3 class="item-title">${escapeHtml(title)}</h3>
                    <p class="item-sub">${escapeHtml(edu.institution)}${edu.grade ? ` · ${escapeHtml(edu.grade)}` : ''}</p>
                  </div>
                  ${dates ? `<span class="mono-meta">${escapeHtml(dates)}</span>` : ''}
                </div>
                ${
                  edu.highlights?.length
                    ? `<ul class="bullets">${edu.highlights
                        .map((h) => `<li>${escapeHtml(h)}</li>`)
                        .join('')}</ul>`
                    : ''
                }
              </article>`;
            })
            .join('')}
        </div>
      </section>`;

    case 'positions':
      return `<section id="positions" class="section">
        <div class="section-head"><h2 class="section-title">Positions of Responsibility</h2></div>
        <div class="stack">
          ${profile.positions
            .map((pos) => {
              const dates = formatDateRange(pos.startDate, pos.endDate);
              return `<article class="card">
                <div class="item-top">
                  <div>
                    <h3 class="item-title">${escapeHtml(pos.title)}</h3>
                    ${pos.organization ? `<p class="item-sub">${escapeHtml(pos.organization)}</p>` : ''}
                  </div>
                  ${dates ? `<span class="mono-meta">${escapeHtml(dates)}</span>` : ''}
                </div>
                ${
                  pos.highlights?.length
                    ? `<ul class="bullets">${pos.highlights
                        .map((h) => `<li>${escapeHtml(h)}</li>`)
                        .join('')}</ul>`
                    : ''
                }
              </article>`;
            })
            .join('')}
        </div>
      </section>`;

    case 'certifications':
      return `<section id="certifications" class="section">
        <div class="section-head"><h2 class="section-title">Certifications</h2></div>
        <div class="grid-3">
          ${profile.certifications
            .map((cert) => {
              const link = safeUrl(cert.link);
              const meta = [cert.issuer, cert.date].filter(Boolean).map(escapeHtml).join(' · ');
              return `<article class="card">
                <h3 class="item-title">${escapeHtml(cert.name)}</h3>
                ${meta ? `<p class="item-body">${meta}</p>` : ''}
                ${
                  link
                    ? `<a href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer" class="action-link">Verify ↗</a>`
                    : ''
                }
              </article>`;
            })
            .join('')}
        </div>
      </section>`;

    case 'achievements':
      return `<section id="achievements" class="section">
        <div class="section-head"><h2 class="section-title">Achievements</h2></div>
        <div class="card">
          <ul class="bullets">${profile.achievements
            .map((item) => `<li>${escapeHtml(item)}</li>`)
            .join('')}</ul>
        </div>
      </section>`;

    case 'contact': {
      const c = profile.contact || {};
      const emailHref = c.email ? safeUrl(`mailto:${c.email}`) : null;
      const telHref = c.phone ? safeUrl(`tel:${c.phone.replace(/\s+/g, '')}`) : null;
      const links = (c.links || []).filter((l) => safeUrl(l.url));
      return `<section id="contact" class="section">
        <div class="card contact-card">
          <div>
            <h2 class="section-title">Contact</h2>
            ${c.location ? `<p class="item-body">${escapeHtml(c.location)}</p>` : ''}
          </div>
          <div class="contact-actions">
            ${
              emailHref
                ? `<a href="${escapeHtml(emailHref)}" class="btn-primary">${escapeHtml(c.email)}</a>`
                : ''
            }
            ${
              telHref
                ? `<a href="${escapeHtml(telHref)}" class="btn-secondary">${escapeHtml(c.phone)}</a>`
                : ''
            }
            ${links
              .map(
                (l) =>
                  `<a href="${escapeHtml(safeUrl(l.url))}" target="_blank" rel="noopener noreferrer" class="btn-secondary">${escapeHtml(l.label)}</a>`
              )
              .join('')}
          </div>
        </div>
      </section>`;
    }

    default:
      return '';
  }
}

/**
 * Renders footer with smooth-scroll back-to-top anchor.
 * @param {object} profile
 * @returns {string}
 */
export function renderFooter(profile) {
  const year = new Date().getFullYear();
  return `<footer class="site-footer">
    <div class="container footer-inner">
      <span>&copy; ${year} ${escapeHtml(profile.name)} · Built with Portfolify</span>
      <a href="#top" class="back-to-top">Back to top &uarr;</a>
    </div>
  </footer>`;
}

