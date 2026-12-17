import crypto from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import { env } from '../config/env.js';
import { ERROR_CODES } from '../shared/schemas/errors.js';
import { AppError } from '../utils/AppError.js';

const getJwtSecretKey = () => new TextEncoder().encode(env.JWT_SECRET);

/**
 * Hashes a plain-text password using scrypt with a random 16-byte salt.
 * @param {string} password
 * @returns {string}
 */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

/**
 * Verifies a password against a stored `salt:hash` string in constant time.
 * @param {string} password
 * @param {string} stored
 * @returns {boolean}
 */
export function verifyPassword(password, stored) {
  const [salt, expectedHex] = String(stored || '').split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

/**
 * Signs a 7-day HS256 JWT for an authenticated user.
 * @param {{ id: string, email: string, name: string }} user
 * @returns {Promise<string>}
 */
export async function signAuthToken(user) {
  return new SignJWT({
    email: user.email,
    name: user.name,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuer('portfolify')
    .setAudience('authenticated')
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getJwtSecretKey());
}

/**
 * Verifies an application-issued HS256 JWT.
 * @param {string} token
 * @returns {Promise<{ id: string, email: string | null, name: string | null, isAnonymous: boolean }>}
 */
export async function verifyAppJwt(token) {
  const { payload } = await jwtVerify(token, getJwtSecretKey(), {
    issuer: 'portfolify',
    audience: 'authenticated',
  });
  if (!payload?.sub) {
    throw new Error('Missing subject');
  }
  return {
    id: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : null,
    name: typeof payload.name === 'string' ? payload.name : null,
    isAnonymous: false,
  };
}

async function ensureSupabaseAuthUserRow(db, user) {
  if (!db?.$executeRaw) return;
  try {
    await db.$executeRaw`
      insert into auth.users (id, email, aud, role, is_anonymous, created_at, updated_at)
      values (${user.id}::uuid, ${user.email}, 'authenticated', 'authenticated', false, now(), now())
      on conflict (id) do nothing
    `;
  } catch {
    // Non-fatal when running against mock DB in tests
  }
}

/**
 * Registers a new user, stores salted password hash in Postgres via Prisma,
 * ensures FK alignment with `auth.users`, and returns user + JWT.
 */
export async function signupUser({ db, name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await db.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(ERROR_CODES.EMAIL_TAKEN);
  }

  const userId = crypto.randomUUID();
  const passwordHash = hashPassword(password);

  const user = await db.user.create({
    data: {
      id: userId,
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
    },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
    },
  });

  await ensureSupabaseAuthUserRow(db, user);

  const token = await signAuthToken(user);
  return { user, token };
}

/**
 * Authenticates an existing user by email & password and issues a JWT.
 */
export async function loginUser({ db, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await db.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new AppError(ERROR_CODES.INVALID_CREDENTIALS);
  }

  await ensureSupabaseAuthUserRow(db, user);

  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
  const token = await signAuthToken(safeUser);
  return { user: safeUser, token };
}

/**
 * Fetches the authenticated user's profile summary.
 */
export async function getCurrentUser({ db, user }) {
  if (db?.user?.findUnique) {
    const found = await db.user.findUnique({
      where: { id: user.id },
      select: { id: true, name: true, email: true, createdAt: true },
    });
    if (found) return found;
  }
  return {
    id: user.id,
    name: user.name || 'Developer',
    email: user.email || null,
  };
}

