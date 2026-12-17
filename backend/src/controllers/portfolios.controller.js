import {
  listPortfolios,
  getPortfolio,
  updatePortfolio,
  checkSlugAvailability,
  publishPortfolio,
  unpublishPortfolio,
  deletePortfolio,
  createPortfolioExportArchive,
} from '../services/portfolio.service.js';

export async function listPortfoliosController(req, res) {
  const data = await listPortfolios({ user: req.user, db: req.prisma });
  res.status(200).json({ success: true, data });
}

export async function getPortfolioController(req, res) {
  const data = await getPortfolio({
    user: req.user,
    db: req.prisma,
    portfolioId: req.params.id,
  });
  res.status(200).json({ success: true, data });
}

export async function patchPortfolioController(req, res) {
  const data = await updatePortfolio({
    user: req.user,
    db: req.prisma,
    portfolioId: req.params.id,
    patch: req.body,
  });
  res.status(200).json({ success: true, data });
}

export async function checkSlugController(req, res) {
  const data = await checkSlugAvailability({
    db: req.prisma,
    slug: req.query.slug || '',
    excludePortfolioId: req.query.excludeId,
  });
  res.status(200).json({ success: true, data });
}

export async function publishPortfolioController(req, res) {
  const data = await publishPortfolio({
    user: req.user,
    db: req.prisma,
    portfolioId: req.params.id,
    slug: req.body.slug,
  });
  res.status(200).json({ success: true, data });
}

export async function unpublishPortfolioController(req, res) {
  const data = await unpublishPortfolio({
    user: req.user,
    db: req.prisma,
    portfolioId: req.params.id,
  });
  res.status(200).json({ success: true, data });
}

export async function exportPortfolioController(req, res) {
  const { archive, filename } = await createPortfolioExportArchive({
    user: req.user,
    db: req.prisma,
    portfolioId: req.params.id,
  });

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  archive.pipe(res);
  await archive.finalize();
}

export async function deletePortfolioController(req, res) {
  const data = await deletePortfolio({
    user: req.user,
    db: req.prisma,
    portfolioId: req.params.id,
  });
  res.status(200).json({ success: true, data });
}
