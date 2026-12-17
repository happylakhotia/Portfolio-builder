import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { httpLogger } from './lib/logger.js';
import routes from './routes/index.js';
import { notFoundHandler } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

/**
 * Creates and configures the Express 5 application (exported separately from server.js for Supertest).
 * @param {object} [locals] Optional dependency overrides attached to `app.locals` for tests.
 * @returns {import('express').Express}
 */
export function createApp(locals = {}) {
  const app = express();

  Object.assign(app.locals, locals);

  app.set('trust proxy', 1);

  app.use(
    helmet({
      // Allow Swagger UI inline scripts/styles on /api/docs while keeping strict CSP on /p/:slug
      contentSecurityPolicy: false,
    })
  );

  const allowedOrigins = env.WEB_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) return callback(null, true);
        if (process.env.VERCEL && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
      exposedHeaders: ['Content-Disposition', 'X-Request-Id'],
    })
  );

  app.use(httpLogger);
  app.use(express.json({ limit: '1mb' }));

  app.use(routes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp;

