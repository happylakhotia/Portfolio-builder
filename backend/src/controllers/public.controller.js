import { env } from '../config/env.js';
import { ERROR_CODES } from '../shared/schemas/errors.js';
import { renderPortfolioHtml } from '../shared/themes/index.js';
import { escapeHtml } from '../shared/themes/_base.js';
import { AppError } from '../utils/AppError.js';
import {
  getPublishedPortfolioBySlug,
  incrementPublicView,
} from '../services/portfolio.service.js';

const PUBLIC_HTML_CSP = [
  "default-src 'none'",
  "style-src 'unsafe-inline' https://fonts.googleapis.com",
  'font-src https://fonts.gstatic.com',
  'img-src https: data:',
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'self'",
].join('; ');

function renderThemedNotFoundHtml(slug) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Portfolio Not Found — Portfolify</title>
  <style>
    body { margin:0; min-height:100vh; display:grid; place-items:center; background:#faf8ff; color:#171b26; font-family: system-ui, sans-serif; padding:24px; }
    .card { max-width:460px; background:#fff; border:1px solid #dfe2f1; border-radius:16px; padding:32px; text-align:center; }
    h1 { margin:0 0 8px; font-size:1.5rem; }
    p { margin:0 0 20px; color:#464555; line-height:1.6; }
    code { background:#f2f3ff; padding:2px 6px; border-radius:6px; font-size:0.9em; }
    a { display:inline-block; padding:10px 18px; border-radius:8px; background:#3525cd; color:#fff; text-decoration:none; font-weight:600; font-size:14px; }
  </style>
</head>
<body>
  <main class="card">
    <h1>Portfolio not found</h1>
    <p>No published portfolio exists at <code>/p/${escapeHtml(slug)}</code>. It may have been unpublished or moved.</p>
    <a href="${escapeHtml(env.WEB_ORIGIN)}">Create Your Portfolio</a>
  </main>
</body>
</html>`;
}

export async function getPublicPortfolioJsonController(req, res) {
  const portfolio = await getPublishedPortfolioBySlug({
    slug: req.params.slug,
    prisma: req.app?.locals?.prisma,
  });

  if (!portfolio) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 'Published portfolio not found.');
  }

  res.status(200).json({ success: true, data: portfolio });
}

export async function renderPublicPortfolioPageController(req, res) {
  const slug = req.params.slug;
  const prismaClient = req.app?.locals?.prisma;
  const portfolio = await getPublishedPortfolioBySlug({ slug, prisma: prismaClient });

  res.setHeader('Content-Security-Policy', PUBLIC_HTML_CSP);
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (!portfolio) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(404).type('html').send(renderThemedNotFoundHtml(slug));
    return;
  }

  const canonicalUrl = `${env.PUBLIC_BASE_URL.replace(/\/$/, '')}/p/${portfolio.slug}`;
  const html = renderPortfolioHtml(portfolio.data, {
    theme: portfolio.theme,
    accent_color: portfolio.accent_color,
    section_order: portfolio.section_order,
    hidden_sections: portfolio.hidden_sections,
    canonicalUrl,
  });

  void incrementPublicView({ slug, prisma: prismaClient });

  res.setHeader('Cache-Control', 'public, max-age=60');
  res.status(200).type('html').send(html);
}
