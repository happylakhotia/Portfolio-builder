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
 * Minimal theme: clean, airy, light-first with generous whitespace and system-first dark mode support.
 * @param {object} profile
 * @param {object} [options]
 * @returns {string}
 */
export function renderMinimalTheme(profile, options = {}) {
  const accent = safeHexColor(options.accent_color || options.accentColor, '#4f46e5');
  const sections = getVisibleSections(profile, options);
  const contactLinks = (profile.contact?.links || []).filter((l) => safeUrl(l.url));
  const hasProjects = sections.some((s) => s.key === 'projects');
  const hasContact = sections.some((s) => s.key === 'contact');

  const styles = `
    :root {
      --accent: ${accent};
      --bg: #faf8ff;
      --surface: #ffffff;
      --surface-soft: #f2f3ff;
      --text: #171b26;
      --muted: #464555;
      --border: #dfe2f1;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --bg: #0f131d;
        --surface: #171b26;
        --surface-soft: #1c1f2a;
        --text: #eef0ff;
        --muted: #b7bad0;
        --border: #2c3142;
      }
    }
    * { box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body {
      margin: 0;
      font-family: "Instrument Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.65;
      -webkit-font-smoothing: antialiased;
    }
    a { color: inherit; }
    .container { max-width: 960px; margin: 0 auto; padding: 0 24px; }
    .site-header {
      position: sticky; top: 0; z-index: 20;
      background: color-mix(in srgb, var(--bg) 90%, transparent);
      backdrop-filter: blur(8px);
      border-bottom: 1px solid var(--border);
    }
    .header-inner { height: 64px; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
    .brand { font-weight: 700; text-decoration: none; font-size: 16px; letter-spacing: -0.02em; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 18px; }
    .nav-links a { text-decoration: none; font-size: 14px; font-weight: 500; color: var(--muted); }
    .nav-links a:hover, .nav-links a:focus-visible { color: var(--accent); }
    main { padding: 56px 0 72px; }
    .hero { padding-bottom: 48px; border-bottom: 1px solid var(--border); }
    .hero h1 { margin: 0; font-size: clamp(2rem, 5vw, 3.25rem); line-height: 1.1; letter-spacing: -0.03em; }
    .hero-role { margin: 10px 0 0; font-size: 1.25rem; font-weight: 600; color: var(--accent); }
    .hero-sub { margin: 16px 0 0; max-width: 62ch; color: var(--muted); font-size: 1.05rem; }
    .hero-actions { margin-top: 24px; display: flex; flex-wrap: wrap; gap: 12px; }
    .btn-primary {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 10px 18px; border-radius: 8px;
      background: var(--accent); color: #ffffff;
      text-decoration: none; font-weight: 600; font-size: 14px;
    }
    .btn-secondary {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 10px 16px; border-radius: 8px;
      background: var(--surface); color: var(--text);
      border: 1px solid var(--border); text-decoration: none; font-weight: 500; font-size: 14px;
    }
    .section { padding-top: 48px; }
    .section-head { margin-bottom: 20px; }
    .section-title { margin: 0; font-size: 1.45rem; letter-spacing: -0.02em; }
    .prose { margin: 0; color: var(--muted); max-width: 68ch; font-size: 1.02rem; }
    .stack, .timeline { display: flex; flex-direction: column; gap: 16px; }
    .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 18px; }
    .grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 18px; }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 22px;
      display: flex; flex-direction: column; gap: 12px;
    }
    .project-card { justify-content: space-between; }
    .item-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
    .item-title { margin: 0; font-size: 1.05rem; font-weight: 600; }
    .item-sub { margin: 4px 0 0; font-size: 0.92rem; color: var(--accent); font-weight: 500; }
    .item-body { margin: 6px 0 0; font-size: 0.95rem; color: var(--muted); }
    .mono-meta { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.8rem; color: var(--muted); }
    .bullets { margin: 4px 0 0; padding-left: 20px; color: var(--muted); display: flex; flex-direction: column; gap: 6px; font-size: 0.95rem; }
    .chips { display: flex; flex-wrap: wrap; gap: 8px; }
    .chip {
      padding: 4px 11px; border-radius: 999px;
      background: var(--surface-soft); border: 1px solid var(--border);
      font-size: 0.8rem; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .card-actions { margin-top: 14px; display: flex; gap: 16px; flex-wrap: wrap; }
    .action-link { font-size: 0.88rem; font-weight: 600; color: var(--accent); text-decoration: none; }
    .action-link.secondary { color: var(--muted); }
    .contact-card { flex-direction: row; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 20px; }
    .contact-actions { display: flex; flex-wrap: wrap; gap: 10px; }
    .site-footer { border-top: 1px solid var(--border); padding: 24px 0; font-size: 0.875rem; color: var(--muted); }
    .footer-inner { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
    .back-to-top { text-decoration: none; color: var(--accent); font-weight: 600; }
    @media (max-width: 640px) {
      .nav-links { display: none; }
      main { padding: 36px 0 56px; }
    }
    @media print {
      .site-header, .back-to-top, .hero-actions { display: none; }
      body { background: #ffffff; color: #111111; }
      .card { break-inside: avoid; box-shadow: none; }
    }
  `;

  const head = renderHead({
    profile,
    canonicalUrl: options.canonicalUrl,
    styles,
    fontsHref:
      'https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&display=swap',
  });

  const hero = `<section class="hero">
    <h1>${escapeHtml(profile.name)}</h1>
    ${profile.headline ? `<p class="hero-role">${escapeHtml(profile.headline)}</p>` : ''}
    ${profile.contact?.location ? `<p class="hero-sub">${escapeHtml(profile.contact.location)}</p>` : ''}
    ${
      hasProjects || hasContact || contactLinks.length
        ? `<div class="hero-actions">
            ${hasProjects ? '<a href="#projects" class="btn-primary">View Projects</a>' : ''}
            ${hasContact ? '<a href="#contact" class="btn-secondary">Contact</a>' : ''}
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

