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
 * Developer theme: dark-first, monospace accents, terminal-style hero (`> hello, I'm ...`).
 * @param {object} profile
 * @param {object} [options]
 * @returns {string}
 */
export function renderDeveloperTheme(profile, options = {}) {
  const accent = safeHexColor(options.accent_color || options.accentColor, '#6366f1');
  const sections = getVisibleSections(profile, options);
  const contactLinks = (profile.contact?.links || []).filter((l) => safeUrl(l.url));
  const hasProjects = sections.some((s) => s.key === 'projects');
  const hasContact = sections.some((s) => s.key === 'contact');

  const styles = `
    :root {
      --accent: ${accent};
      --bg: #0b0f19;
      --surface: #131928;
      --surface-soft: #1a2236;
      --text: #eef2ff;
      --muted: #9aa5c4;
      --border: #26314d;
    }
    @media (prefers-color-scheme: light) {
      :root {
        --bg: #f8fafc;
        --surface: #ffffff;
        --surface-soft: #f1f5f9;
        --text: #0f172a;
        --muted: #475569;
        --border: #cbd5e1;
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
    }
    a { color: inherit; }
    .container { max-width: 1020px; margin: 0 auto; padding: 0 24px; }
    .site-header {
      position: sticky; top: 0; z-index: 20;
      background: color-mix(in srgb, var(--bg) 92%, transparent);
      backdrop-filter: blur(8px);
      border-bottom: 1px solid var(--border);
    }
    .header-inner { height: 64px; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
    .brand { font-family: "Spline Sans Mono", ui-monospace, monospace; font-weight: 600; text-decoration: none; font-size: 15px; color: var(--accent); }
    .nav-links { display: flex; flex-wrap: wrap; gap: 18px; }
    .nav-links a { font-family: "Spline Sans Mono", ui-monospace, monospace; text-decoration: none; font-size: 13px; color: var(--muted); }
    .nav-links a:hover, .nav-links a:focus-visible { color: var(--text); }
    main { padding: 48px 0 72px; }
    .terminal-hero {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 32px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.25);
    }
    .terminal-prompt {
      font-family: "Spline Sans Mono", ui-monospace, monospace;
      font-size: 0.9rem;
      color: var(--accent);
      margin: 0 0 12px;
    }
    .terminal-hero h1 { margin: 0; font-size: clamp(2rem, 5vw, 3.1rem); letter-spacing: -0.03em; line-height: 1.1; }
    .hero-role { margin: 10px 0 0; font-family: "Spline Sans Mono", ui-monospace, monospace; font-size: 1.05rem; color: var(--muted); }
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
      background: var(--surface-soft); color: var(--text);
      border: 1px solid var(--border); text-decoration: none; font-size: 14px;
      font-family: "Spline Sans Mono", ui-monospace, monospace;
    }
    .section { padding-top: 48px; }
    .section-head { margin-bottom: 18px; display: flex; align-items: center; gap: 10px; }
    .section-title { margin: 0; font-size: 1.35rem; font-family: "Spline Sans Mono", ui-monospace, monospace; letter-spacing: -0.02em; }
    .section-title::before { content: "// "; color: var(--accent); }
    .prose { margin: 0; color: var(--muted); max-width: 70ch; }
    .stack, .timeline { display: flex; flex-direction: column; gap: 16px; }
    .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 18px; }
    .grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 18px; }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 20px;
      display: flex; flex-direction: column; gap: 12px;
    }
    .project-card { justify-content: space-between; border-top: 3px solid var(--accent); }
    .item-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
    .item-title { margin: 0; font-size: 1.05rem; font-weight: 600; }
    .item-sub { margin: 4px 0 0; font-size: 0.9rem; color: var(--accent); font-family: "Spline Sans Mono", ui-monospace, monospace; }
    .item-body { margin: 6px 0 0; font-size: 0.94rem; color: var(--muted); }
    .mono-meta { font-family: "Spline Sans Mono", ui-monospace, monospace; font-size: 0.78rem; color: var(--muted); }
    .bullets { margin: 4px 0 0; padding-left: 18px; color: var(--muted); display: flex; flex-direction: column; gap: 6px; font-size: 0.94rem; }
    .chips { display: flex; flex-wrap: wrap; gap: 8px; }
    .chip {
      padding: 4px 10px; border-radius: 6px;
      background: var(--surface-soft); border: 1px solid var(--border);
      font-size: 0.78rem; font-family: "Spline Sans Mono", ui-monospace, monospace;
      color: var(--text);
    }
    .card-actions { margin-top: 14px; display: flex; gap: 16px; flex-wrap: wrap; }
    .action-link { font-family: "Spline Sans Mono", ui-monospace, monospace; font-size: 0.85rem; font-weight: 600; color: var(--accent); text-decoration: none; }
    .action-link.secondary { color: var(--muted); }
    .contact-card { flex-direction: row; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px; }
    .contact-actions { display: flex; flex-wrap: wrap; gap: 10px; }
    .site-footer { border-top: 1px solid var(--border); padding: 24px 0; font-size: 0.85rem; color: var(--muted); font-family: "Spline Sans Mono", ui-monospace, monospace; }
    .footer-inner { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
    .back-to-top { text-decoration: none; color: var(--accent); }
    @media (max-width: 640px) {
      .nav-links { display: none; }
      .terminal-hero { padding: 22px; }
    }
    @media print {
      .site-header, .back-to-top, .hero-actions { display: none; }
      body { background: #ffffff; color: #111111; }
      .card, .terminal-hero { border-color: #cccccc; box-shadow: none; }
    }
  `;

  const head = renderHead({
    profile,
    canonicalUrl: options.canonicalUrl,
    styles,
    fontsHref:
      'https://fonts.googleapis.com/css2?family=Spline+Sans+Mono:wght@400;500;600&display=swap',
  });

  const hero = `<section class="terminal-hero">
    <p class="terminal-prompt">&gt; hello, I'm ${escapeHtml(profile.name)}</p>
    <h1>${escapeHtml(profile.name)}</h1>
    ${profile.headline ? `<p class="hero-role">${escapeHtml(profile.headline)}</p>` : ''}
    ${
      hasProjects || hasContact || contactLinks.length
        ? `<div class="hero-actions">
            ${hasProjects ? '<a href="#projects" class="btn-primary">ls ./projects</a>' : ''}
            ${hasContact ? '<a href="#contact" class="btn-secondary">ping --contact</a>' : ''}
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

