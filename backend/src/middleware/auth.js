import { createRemoteJWKSet, jwtVerify } from 'jose';
import { env, isSupabaseConfigured } from '../config/env.js';
import { adminClient } from '../lib/supabase.js';
import { prisma } from '../lib/prisma.js';
import { verifyAppJwt } from '../services/auth.service.js';
import { ERROR_CODES } from '../shared/schemas/errors.js';
import { AppError } from '../utils/AppError.js';

let cachedJwks = null;
let cachedUrl = '';

function getJwks() {
  if (!env.SUPABASE_URL) return null;
  if (!cachedJwks || cachedUrl !== env.SUPABASE_URL) {
    const jwksUrl = new URL('/auth/v1/.well-known/jwks.json', env.SUPABASE_URL);
    cachedJwks = createRemoteJWKSet(jwksUrl);
    cachedUrl = env.SUPABASE_URL;
  }
  return cachedJwks;
}

/**
 * Verifies either an app-issued HS256 JWT or a Supabase Auth JWT (JWKS / getUser fallback).
 * @param {string} token
 * @returns {Promise<{ id: string, email: string | null, name?: string | null, isAnonymous: boolean }>}
 */
async function verifyBearerToken(token) {
  try {
    return await verifyAppJwt(token);
  } catch {
    // Not an app-issued JWT; check Supabase Auth if configured
  }

  if (isSupabaseConfigured()) {
    const jwks = getJwks();
    if (jwks) {
      try {
        const issuer = `${env.SUPABASE_URL.replace(/\/$/, '')}/auth/v1`;
        const { payload } = await jwtVerify(token, jwks, {
          issuer,
          audience: 'authenticated',
        });
        if (payload?.sub) {
          return {
            id: payload.sub,
            email: typeof payload.email === 'string' ? payload.email : null,
            name: null,
            isAnonymous: Boolean(payload.is_anonymous),
          };
        }
      } catch {
        // Fallback to getUser
      }
    }

    if (adminClient) {
      const { data, error } = await adminClient.auth.getUser(token);
      if (!error && data?.user) {
        return {
          id: data.user.id,
          email: data.user.email || null,
          name: null,
          isAnonymous: Boolean(data.user.is_anonymous),
        };
      }
    }
  }

  throw new AppError(ERROR_CODES.UNAUTHORIZED, 'Invalid or expired authentication token.');
}

/**
 * Express middleware enforcing Bearer JWT authentication and attaching `req.user` and `req.prisma`.
 */
export async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(ERROR_CODES.UNAUTHORIZED, 'Missing Bearer token.');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new AppError(ERROR_CODES.UNAUTHORIZED, 'Missing Bearer token.');
    }

    const db = req.app?.locals?.prisma || prisma;
    if (!db) {
      throw new AppError(
        ERROR_CODES.INTERNAL_ERROR,
        'Database is not configured on the server (missing DATABASE_URL).'
      );
    }

    const verifier = req.app?.locals?.verifyJwt || verifyBearerToken;
    req.user = await verifier(token);
    req.token = token;
    req.prisma = db;
    return next();
  } catch (err) {
    return next(err);
  }
}
