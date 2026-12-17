import {
  escapeHtml,
  safeHexColor,
  safeUrl,
  getVisibleSections,
  renderHead,
  renderStickyNav,
  renderSectionContent,
  renderFooter,
} from './_base.js';

/**
 * Editorial theme: serif display headings, magazine-style typography, and timeline rail for experience.
 * @param {object} profile
 * @param {object} [options]
 * @returns {string}
 */
export function renderEditorialTheme(profile, options = {}) {
  const accent = safeHexColor(options.accent_color || options.accentColor, '#3525cd');
  const sections = getVisibleSections(profile, options);
  const contactLinks = (profile.contact?.links || []).filter((l) => safeUrl(l.url));
  const hasProjects = sections.some((s) => s.key === 'projects');
  const hasContact = sections.some((s) => s.key === 'contact');

  const styles = `
    :root {
      --accent: ${accent};
      --bg: #fdfcf9;
      --surface: #ffffff;
      --surface-soft: #f5f3ee;
      --text: #19191b;
      --muted: #52525b;
      --border: #e4e2dc;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --bg: #111114;
        --surface: #19191e;
        --surface-soft: #222229;
        --text: #f4f4f6;
        --muted: #a1a1aa;
        --border: #2c2c35;
      }
    }
    * { box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body {
      margin: 0;
      font-family: Georgia, "Times New Roman", serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.7;
    }
    a { color: inherit; }
    .container { max-width: 920px; margin: 0 auto; padding: 0 24px; }
    .site-header {
      position: sticky; top: 0; z-index: 20;
      background: color-mix(in srgb, var(--bg) 94%, transparent);
      backdrop-filter: blur(8px);
      border-bottom: 1px solid var(--border);
    }
    .header-inner { height: 64px; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
    .brand { font-family: "Newsreader", Georgia, serif; font-weight: 700; text-decoration: none; font-size: 1.15rem; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 18px; font-family: system-ui, sans-serif; }
    .nav-links a { text-decoration: none; font-size: 13px; letter-spacing: 0.04em; text-transform: uppercase; color: var(--muted); }
    .nav-links a:hover, .nav-links a:focus-visible { color: var(--accent); }
    main { padding: 56px 0 72px; }
    .hero { padding-bottom: 44px; border-bottom: 2px solid var(--text); }
    .hero h1 { font-family: "Newsreader", Georgia, serif; margin: 0; font-size: clamp(2.4rem, 5.5vw, 3.8rem); font-weight: 700; line-height: 1.05; letter-spacing: -0.02em; }
    .hero-role { margin: 12px 0 0; font-family: system-ui, sans-serif; font-size: 1rem; text-transform: uppercase; letter-spacing: 0.1em; color: var(--accent); font-weight: 600; }
    .hero-actions { margin-top: 24px; display: flex; flex-wrap: wrap; gap: 12px; font-family: system-ui, sans-serif; }
    .btn-primary {
      display: inline-flex; align-items: center;
      padding: 10px 18px; border-radius: 6px;
      background: var(--accent); color: #ffffff;
      text-decoration: none; font-weight: 600; font-size: 14px;
    }
    .btn-secondary {
      display: inline-flex; align-items: center;
      padding: 10px 16px; border-radius: 6px;
      background: var(--surface); color: var(--text);
      border: 1px solid var(--border); text-decoration: none; font-size: 14px;
    }
    .section { padding-top: 48px; }
    .section-head { margin-bottom: 22px; border-bottom: 1px solid var(--border); padding-bottom: 8px; }
    .section-title { font-family: "Newsreader", Georgia, serif; margin: 0; font-size: 1.65rem; font-weight: 700; }
    .prose { margin: 0; color: var(--muted); font-size: 1.08rem; max-width: 64ch; }
    .stack { display: flex; flex-direction: column; gap: 18px; }
    .timeline { display: flex; flex-direction: column; gap: 20px; border-left: 2px solid var(--accent); padding-left: 22px; }
    .timeline-item { position: relative; }
    .timeline-item::before {
      content: ""; position: absolute; left: -29px; top: 24px;
      width: 10px; height: 10px; border-radius: 999px;
      background: var(--accent); border: 2px solid var(--bg);
    }
    .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px; }
    .grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 18px; }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 22px;
      display: flex; flex-direction: column; gap: 10px;
    }
    .project-card { justify-content: space-between; }
    .item-top { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; flex-wrap: wrap; }
    .item-title { font-family: "Newsreader", Georgia, serif; margin: 0; font-size: 1.2rem; font-weight: 700; }
    .item-sub { margin: 2px 0 0; font-family: system-ui, sans-serif; font-size: 0.9rem; color: var(--accent); font-weight: 600; }
    .item-body { margin: 6px 0 0; font-size: 0.96rem; color: var(--muted); }
    .mono-meta { font-family: system-ui, sans-serif; font-size: 0.82rem; color: var(--muted); }
    .bullets { margin: 6px 0 0; padding-left: 20px; color: var(--muted); display: flex; flex-direction: column; gap: 6px; font-size: 0.96rem; }
    .chips { display: flex; flex-wrap: wrap; gap: 8px; font-family: system-ui, sans-serif; }
    .chip { padding: 3px 10px; border-radius: 4px; background: var(--surface-soft); border: 1px solid var(--border); font-size: 0.78rem; }
    .card-actions { margin-top: 14px; display: flex; gap: 16px; font-family: system-ui, sans-serif; }
    .action-link { font-size: 0.88rem; font-weight: 600; color: var(--accent); text-decoration: none; }
    .action-link.secondary { color: var(--muted); }
    .contact-card { flex-direction: row; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px; }
    .contact-actions { display: flex; flex-wrap: wrap; gap: 10px; font-family: system-ui, sans-serif; }
    .site-footer { border-top: 1px solid var(--border); padding: 24px 0; font-family: system-ui, sans-serif; font-size: 0.85rem; color: var(--muted); }
    .footer-inner { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
    .back-to-top { text-decoration: none; color: var(--accent); font-weight: 600; }
    @media (max-width: 640px) {
      .nav-links { display: none; }
    }
    @media print {
      .site-header, .back-to-top, .hero-actions { display: none; }
      body { background: #ffffff; color: #111111; }
    }
  `;

  const head = renderHead({
    profile,
    canonicalUrl: options.canonicalUrl,
    styles,
    fontsHref: 'https://fonts.googleapis.com/css2?family=Newsreader:wght@600;700&display=swap',
  });

  const hero = `<section class="hero">
    <h1>${escapeHtml(profile.name)}</h1>
    ${profile.headline ? `<p class="hero-role">${escapeHtml(profile.headline)}</p>` : ''}
    ${
      hasProjects || hasContact || contactLinks.length
        ? `<div class="hero-actions">
            ${hasProjects ? '<a href="#projects" class="btn-primary">Selected Work</a>' : ''}
            ${hasContact ? '<a href="#contact" class="btn-secondary">Get in Touch</a>' : ''}
            ${contactLinks
              .slice(0, 3)
              .map(
                (l) =>
                  `<a href="${escapeHtml(safeUrl(l.url))}" target="_blank" rel="noopener noreferrer" class="btn-secondary">${escapeHtml(l.label)}</a>`
              )
              .join('')}
          </div>`
        : ''
    }
  </section>`;

  const bodySections = sections.map((s) => renderSectionContent(profile, s.key)).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
${head}
<body id="top">
  ${renderStickyNav(profile, sections)}
  <main class="container">
    ${hero}
    ${bodySections}
  </main>
  ${renderFooter(profile)}
</body>
</html>`;
}

