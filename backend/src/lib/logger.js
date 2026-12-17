import crypto from 'node:crypto';
import pino from 'pino';
import pinoHttp from 'pino-http';
import { env } from '../config/env.js';

const isDev = env.NODE_ENV === 'development';

const cleanDevStream = {
  write(chunk) {
    try {
      const log = JSON.parse(chunk);
      const level = log.level ?? 30;
      const prefix = level >= 50 ? 'ERROR' : level >= 40 ? 'WARN' : 'API';

      if (log.stage) {
        const extra = log.totalMs ? ` total=${log.totalMs}ms` : '';
        const parser = log.parser ? ` (${log.parser})` : '';
        console.log(`[${prefix}] pipeline ${log.stage} ${log.durationMs}ms${parser}${extra}`);
        return;
      }

      if (log.req && log.res) {
        console.log(
          `[${prefix}] ${log.req.method} ${log.req.url} ${log.res.statusCode} (${log.responseTime}ms)`
        );
        return;
      }

      if (log.msg) {
        const suffix = log.port ? ` on http://localhost:${log.port}` : '';
        console.log(`[${prefix}] ${log.msg}${suffix}`);
      }
    } catch {
      process.stdout.write(chunk);
    }
  },
};

/**
 * Structured Pino logger.
 * Uses concise human-readable lines in development and JSON lines in production;
 * redacts auth headers and never logs raw resume text or PII.
 */
export const logger = pino(
  {
    level: env.NODE_ENV === 'test' ? 'silent' : env.LOG_LEVEL,
    base: undefined,
    redact: {
      paths: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
      censor: '[REDACTED]',
    },
  },
  isDev ? cleanDevStream : undefined
);

const POLLING_STATUS_RE = /^\/api\/v1\/resumes\/[^/]+$/;

/**
 * HTTP request logger middleware.
 * In development, logs only 4xx/5xx responses so the terminal stays clean;
 * in production, logs every structured request with its request ID.
 */
export const httpLogger = pinoHttp({
  logger,
  genReqId(req, res) {
    const existing = req.headers['x-request-id'];
    const id = typeof existing === 'string' && existing ? existing : crypto.randomUUID();
    res.setHeader('x-request-id', id);
    return id;
  },
  autoLogging: {
    ignore(req) {
      if (req.method === 'GET' && POLLING_STATUS_RE.test(req.url)) return true;
      if (req.method === 'GET' && req.url === '/api/v1/health') return true;
      return false;
    },
  },
  customLogLevel(_req, res, err) {
    if (res.statusCode >= 500 || err) return 'error';
    if (res.statusCode >= 400) return 'warn';
    return isDev ? 'debug' : 'info';
  },
  serializers: {
    req(req) {
      return {
        id: req.id,
        method: req.method,
        url: req.url,
      };
    },
    res(res) {
      return {
        statusCode: res.statusCode,
      };
    },
  },
});
