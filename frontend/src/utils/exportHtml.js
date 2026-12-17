function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildStandalonePortfolioHtml({ portfolio, template, visibleSections }) {
  const templateLabel =
    template === 'editorial'
      ? 'Editorial Mono'
      : template === 'bento'
      ? 'Modern Bento'
      : 'Linear Minimal';

  const bodyBg =
    template === 'editorial'
      ? '#FFFFFF'
      : template === 'bento'
      ? '#F2F3FF'
      : '#FAF8FF';

  const skillsHtml = visibleSections.skills
    ? `
      <section id="skills" style="border-top:1px solid rgba(199,196,216,0.5);padding-top:48px;">
        <h2 style="font-family:'Wix Madefor Display',sans-serif;font-size:24px;margin:0 0 6px;">Technical Skills</h2>
        <p style="color:#464555;margin:0 0 24px;">Core languages, frameworks, and data systems.</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:20px;">
          ${portfolio.skillGroups
            .map(
              (group) => `
            <article style="background:#FFFFFF;border:1px solid rgba(199,196,216,0.6);border-radius:16px;padding:24px;">
              <h3 style="font-size:16px;margin:0 0 14px;">${escapeHtml(group.category)}</h3>
              <div style="display:flex;flex-wrap:wrap;gap:8px;">
                ${group.skills
                  .map(
                    (s) =>
                      `<span style="padding:4px 12px;border-radius:9999px;background:#F2F3FF;border:1px solid rgba(199,196,216,0.5);font-family:'Spline Sans Mono',monospace;font-size:12px;">${escapeHtml(s)}</span>`
                  )
                  .join('')}
              </div>
            </article>`
            )
            .join('')}
        </div>
      </section>`
    : '';

  const experienceHtml = visibleSections.experience
    ? `
      <section id="experience" style="border-top:1px solid rgba(199,196,216,0.5);padding-top:48px;">
        <h2 style="font-family:'Wix Madefor Display',sans-serif;font-size:24px;margin:0 0 24px;">Experience</h2>
        <div style="display:flex;flex-direction:column;gap:20px;border-left:2px solid rgba(199,196,216,0.6);padding-left:24px;">
          ${portfolio.experience
            .slice(0, 2)
            .map(
              (exp) => `
            <article style="background:#FFFFFF;border:1px solid rgba(199,196,216,0.6);border-radius:16px;padding:24px;">
              <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
                <div>
                  <h3 style="font-size:18px;margin:0;">${escapeHtml(exp.title)}</h3>
                  <p style="color:#3525CD;font-weight:600;font-size:14px;margin:4px 0 0;">${escapeHtml(exp.company)}</p>
                </div>
                <span style="font-family:'Spline Sans Mono',monospace;font-size:12px;color:#464555;">${escapeHtml(exp.period)}</span>
              </div>
              <ul style="margin:0;padding-left:18px;color:#464555;line-height:1.6;">
                ${exp.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}
              </ul>
            </article>`
            )
            .join('')}
        </div>
      </section>`
    : '';

  const projectsHtml = `
    <section id="projects" style="border-top:1px solid rgba(199,196,216,0.5);padding-top:48px;">
      <h2 style="font-family:'Wix Madefor Display',sans-serif;font-size:24px;margin:0 0 6px;">Featured Projects</h2>
      <p style="color:#464555;margin:0 0 24px;">Selected production applications and open-source work.</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:24px;">
        ${portfolio.projects
          .map(
            (proj) => `
          <article style="background:#FFFFFF;border:1px solid rgba(199,196,216,0.6);border-radius:16px;padding:24px;display:flex;flex-direction:column;justify-content:space-between;gap:16px;">
            <div>
              <h3 style="font-size:18px;margin:0 0 8px;">${escapeHtml(proj.title)}</h3>
              <p style="color:#464555;line-height:1.5;margin:0 0 14px;">${escapeHtml(proj.description)}</p>
              <div style="display:flex;flex-wrap:wrap;gap:8px;">
                ${proj.stack
                  .map(
                    (tech) =>
                      `<span style="padding:3px 10px;border-radius:9999px;background:#F2F3FF;font-family:'Spline Sans Mono',monospace;font-size:12px;">${escapeHtml(tech)}</span>`
                  )
                  .join('')}
              </div>
            </div>
          </article>`
          )
          .join('')}
      </div>
    </section>`;

  const achievementsHtml = visibleSections.achievements
    ? `
      <section id="achievements" style="border-top:1px solid rgba(199,196,216,0.5);padding-top:48px;">
        <h2 style="font-family:'Wix Madefor Display',sans-serif;font-size:24px;margin:0 0 24px;">Achievements &amp; Certifications</h2>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:20px;">
          ${portfolio.achievements
            .map(
              (item) => `
            <article style="background:#FFFFFF;border:1px solid rgba(199,196,216,0.6);border-radius:16px;padding:24px;">
              <h3 style="font-size:16px;margin:0 0 6px;">${escapeHtml(item.title)}</h3>
              <p style="font-size:13px;color:#464555;margin:0;">${escapeHtml(item.description)}</p>
            </article>`
            )
            .join('')}
        </div>
      </section>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(portfolio.name)} — ${escapeHtml(portfolio.role)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Wix+Madefor+Display:wght@600;700&family=Instrument+Sans:wght@400;500;600&family=Spline+Sans+Mono:wght@400;500&display=swap" rel="stylesheet" />
</head>
<body style="margin:0;background:${bodyBg};color:#171B26;font-family:'Instrument Sans',sans-serif;">
  <main style="max-width:980px;margin:0 auto;padding:48px 24px;display:flex;flex-direction:column;gap:56px;">
    <section>
      <p style="font-family:'Spline Sans Mono',monospace;font-size:12px;color:#3525CD;margin:0 0 12px;">${escapeHtml(templateLabel)} · ${escapeHtml(portfolio.availability)}</p>
      <h1 style="font-family:'Wix Madefor Display',sans-serif;font-size:48px;line-height:1.1;margin:0 0 8px;">${escapeHtml(portfolio.name)}</h1>
      <p style="font-family:'Wix Madefor Display',sans-serif;font-size:22px;color:#3525CD;margin:0 0 16px;">${escapeHtml(portfolio.role)}</p>
      <p style="font-size:18px;color:#464555;max-width:62ch;margin:0 0 24px;">${escapeHtml(portfolio.tagline)}</p>
      <div style="display:flex;gap:12px;flex-wrap:wrap;">
        <a href="#projects" style="padding:10px 20px;border-radius:8px;background:linear-gradient(90deg,#3525CD,#2563EB);color:#FFF;text-decoration:none;font-weight:600;font-size:14px;">View Projects</a>
        <a href="mailto:${escapeHtml(portfolio.email)}" style="padding:10px 20px;border-radius:8px;background:#FFF;border:1px solid #C7C4D8;color:#171B26;text-decoration:none;font-weight:600;font-size:14px;">${escapeHtml(portfolio.email)}</a>
      </div>
    </section>
    <section id="about" style="border-top:1px solid rgba(199,196,216,0.5);padding-top:48px;">
      <h2 style="font-family:'Wix Madefor Display',sans-serif;font-size:24px;margin:0 0 14px;">About Me</h2>
      ${portfolio.about.map((p) => `<p style="color:#464555;line-height:1.65;margin:0 0 12px;">${escapeHtml(p)}</p>`).join('')}
    </section>
    ${skillsHtml}
    ${experienceHtml}
    ${projectsHtml}
    ${achievementsHtml}
    <footer style="border-top:1px solid rgba(199,196,216,0.5);padding-top:24px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;font-size:13px;color:#464555;">
      <span>© 2026 ${escapeHtml(portfolio.name)}. All rights reserved.</span>
      <span>Built with Portfolify</span>
    </footer>
  </main>
</body>
</html>`;
}

export function triggerHtmlDownload(filename, htmlString) {
  const blob = new Blob([htmlString], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

