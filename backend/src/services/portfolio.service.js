import archiver from 'archiver';
import { prisma as defaultPrisma, serializePortfolio } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { ERROR_CODES } from '../shared/schemas/errors.js';
import { renderPortfolioHtml } from '../shared/themes/index.js';
import { AppError } from '../utils/AppError.js';
import { validateSlugFormat } from '../utils/slug.js';

/**
 * Lists all portfolios belonging to the authenticated user.
 */
export async function listPortfolios({ user, db }) {
  const rows = await db.portfolio.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: 'desc' },
  });

  return rows.map(serializePortfolio);
}

/**
 * Fetches a single portfolio owned by the user.
 */
export async function getPortfolio({ user, db, portfolioId }) {
  const row = await db.portfolio.findFirst({
    where: {
      id: portfolioId,
      userId: user.id,
    },
  });

  if (!row) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 'Portfolio not found.');
  }

  return serializePortfolio(row);
}

/**
 * Partially updates portfolio data, theme, accent color, section order, or hidden sections.
 */
export async function updatePortfolio({ user, db, portfolioId, patch }) {
  const existing = await db.portfolio.findFirst({
    where: {
      id: portfolioId,
      userId: user.id,
    },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 'Portfolio not found.');
  }

  const updateData = {};
  if (patch.data !== undefined) updateData.data = patch.data;
  if (patch.theme !== undefined) updateData.theme = patch.theme;
  if (patch.accent_color !== undefined) updateData.accentColor = patch.accent_color;
  if (patch.section_order !== undefined) updateData.sectionOrder = patch.section_order;
  if (patch.hidden_sections !== undefined) updateData.hiddenSections = patch.hidden_sections;

  const updated = await db.portfolio.update({
    where: { id: portfolioId },
    data: updateData,
  });

  return serializePortfolio(updated);
}

/**
 * Checks slug format, reserved names, and uniqueness across portfolios via Prisma.
 */
export async function checkSlugAvailability({ db, slug, excludePortfolioId }) {
  const formatCheck = validateSlugFormat(slug);
  if (!formatCheck.valid) {
    return {
      slug: formatCheck.slug,
      available: false,
      reason: formatCheck.reason,
    };
  }

  const conflict = await db.portfolio.findFirst({
    where: {
      slug: formatCheck.slug,
      ...(excludePortfolioId ? { id: { not: excludePortfolioId } } : {}),
    },
    select: { id: true },
  });

  if (conflict) {
    return {
      slug: formatCheck.slug,
      available: false,
      reason: 'This slug is already in use.',
    };
  }

  return {
    slug: formatCheck.slug,
    available: true,
    reason: null,
  };
}

/**
 * Publishes a portfolio to a custom slug.
 */
export async function publishPortfolio({ user, db, portfolioId, slug }) {
  const existing = await db.portfolio.findFirst({
    where: {
      id: portfolioId,
      userId: user.id,
    },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 'Portfolio not found.');
  }

  const availability = await checkSlugAvailability({
    db,
    slug,
    excludePortfolioId: portfolioId,
  });

  if (!availability.available) {
    const isReservedOrFormat = !validateSlugFormat(slug).valid;
    throw new AppError(
      isReservedOrFormat ? ERROR_CODES.SLUG_INVALID : ERROR_CODES.SLUG_TAKEN,
      availability.reason
    );
  }

  try {
    const updated = await db.portfolio.update({
      where: { id: portfolioId },
      data: {
        slug: availability.slug,
        isPublished: true,
        publishedAt: new Date(),
      },
    });

    const serialized = serializePortfolio(updated);
    return {
      ...serialized,
      publicUrl: `${env.PUBLIC_BASE_URL.replace(/\/$/, '')}/p/${serialized.slug}`,
    };
  } catch (err) {
    if (err?.code === 'P2002') {
      throw new AppError(ERROR_CODES.SLUG_TAKEN);
    }
    throw new AppError(ERROR_CODES.INTERNAL_ERROR, 'Failed to publish portfolio.');
  }
}

/**
 * Unpublishes a portfolio while preserving its data and slug reservation.
 */
export async function unpublishPortfolio({ user, db, portfolioId }) {
  const existing = await db.portfolio.findFirst({
    where: {
      id: portfolioId,
      userId: user.id,
    },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 'Portfolio not found.');
  }

  const updated = await db.portfolio.update({
    where: { id: portfolioId },
    data: { isPublished: false },
  });

  return serializePortfolio(updated);
}

/**
 * Deletes a portfolio owned by the user.
 */
export async function deletePortfolio({ user, db, portfolioId }) {
  const res = await db.portfolio.deleteMany({
    where: {
      id: portfolioId,
      userId: user.id,
    },
  });

  if (res.count === 0) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 'Portfolio not found.');
  }

  return { id: portfolioId };
}

/**
 * Builds a ZIP archive stream containing a self-contained `index.html` and `README.txt`.
 */
export async function createPortfolioExportArchive({ user, db, portfolioId }) {
  const portfolio = await getPortfolio({ user, db, portfolioId });
  const canonicalUrl = portfolio.slug
    ? `${env.PUBLIC_BASE_URL.replace(/\/$/, '')}/p/${portfolio.slug}`
    : undefined;

  const html = renderPortfolioHtml(portfolio.data, {
    theme: portfolio.theme,
    accent_color: portfolio.accent_color,
    section_order: portfolio.section_order,
    hidden_sections: portfolio.hidden_sections,
    canonicalUrl,
  });

  const readme = [
    `Portfolify Static Export — ${portfolio.data?.name || 'Portfolio'}`,
    '====================================================',
    '',
    'Files included:',
    '- index.html : Self-contained static portfolio website (zero external JS required)',
    '',
    'How to deploy:',
    '1. Open index.html directly in any browser to preview locally.',
    '2. Drag and drop this folder onto Netlify Drop, Vercel, Cloudflare Pages, or GitHub Pages.',
    '',
  ].join('\n');

  const archive = archiver('zip', { zlib: { level: 9 } });
  archive.append(html, { name: 'index.html' });
  archive.append(readme, { name: 'README.txt' });

  const fileSlug = portfolio.slug || portfolio.id.slice(0, 8);
  return { archive, filename: `portfolio-${fileSlug}.zip` };
}

/**
 * Loads a published portfolio by slug for public JSON and SSR HTML routes.
 */
export async function getPublishedPortfolioBySlug({ slug, prisma }) {
  const db = prisma || defaultPrisma;
  if (!db) {
    throw new AppError(ERROR_CODES.INTERNAL_ERROR, 'Database client unavailable.');
  }

  const row = await db.portfolio.findFirst({
    where: {
      slug,
      isPublished: true,
    },
  });

  return serializePortfolio(row);
}

/**
 * Atomically increments `view_count` for a published portfolio via Prisma.
 */
export async function incrementPublicView({ slug, prisma }) {
  const db = prisma || defaultPrisma;
  if (!db) return;
  try {
    await db.portfolio.updateMany({
      where: {
        slug,
        isPublished: true,
      },
      data: {
        viewCount: { increment: 1 },
      },
    });
  } catch {
    // Non-fatal: never block rendering a public portfolio if analytics update fails
  }
}
