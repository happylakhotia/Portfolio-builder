import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import yaml from 'js-yaml';
import swaggerUi from 'swagger-ui-express';
import { apiRateLimiter } from '../middleware/rateLimit.js';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import resumesRoutes from './resumes.routes.js';
import portfoliosRoutes from './portfolios.routes.js';
import { publicApiRouter, publicPageRouter } from './public.routes.js';
import meRoutes from './me.routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const openApiPath = path.resolve(__dirname, '../docs/openapi.yaml');

const router = Router();

// Root info & silent favicon handling for direct browser visits / Vercel health checks
router.get('/', (_req, res) => {
  res.json({
    success: true,
    data: {
      service: 'Portfolify API',
      status: 'ok',
      health: '/api/v1/health',
      docs: '/api/docs',
    },
  });
});

router.get(['/favicon.ico', '/favicon.png'], (_req, res) => {
  res.status(204).end();
});

// Swagger UI docs
const openApiDoc = yaml.load(fs.readFileSync(openApiPath, 'utf8'));
router.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiDoc));

// Public server-rendered portfolio pages at /p/:slug
router.use('/p', apiRateLimiter, publicPageRouter);

// API v1 routes
const apiV1 = Router();
apiV1.use(apiRateLimiter);
apiV1.use('/health', healthRoutes);
apiV1.use('/auth', authRoutes);
apiV1.use('/resumes', resumesRoutes);
apiV1.use('/portfolios', portfoliosRoutes);
apiV1.use('/public', publicApiRouter);
apiV1.use('/me', meRoutes);

router.use('/api/v1', apiV1);

export default router;

