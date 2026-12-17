import { createApp } from '../src/app.js';

const app = createApp();

export const config = {
  maxDuration: 60,
};

/**
 * Explicit Vercel Node serverless handler so every path (including `/`)
 * invokes the singleton Express app reliably.
 * @param {import('http').IncomingMessage} req
 * @param {import('http').ServerResponse} res
 */
export default function handler(req, res) {
  if (!req.url) {
    req.url = '/';
  }
  return app(req, res);
}
