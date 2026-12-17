import { prisma } from '../lib/prisma.js';
import { ERROR_CODES } from '../shared/schemas/errors.js';
import { AppError } from '../utils/AppError.js';
import { signupUser, loginUser, getCurrentUser, createGuestSession } from '../services/auth.service.js';

function resolveDb(req) {
  const db = req.app?.locals?.prisma || prisma;
  if (!db) {
    throw new AppError(ERROR_CODES.INTERNAL_ERROR, 'Database is not configured on the server.');
  }
  return db;
}

export async function signupController(req, res) {
  const data = await signupUser({
    db: resolveDb(req),
    name: req.body.name,
    email: req.body.email,
    password: req.body.password,
  });
  res.status(201).json({ success: true, data });
}

export async function loginController(req, res) {
  const data = await loginUser({
    db: resolveDb(req),
    email: req.body.email,
    password: req.body.password,
  });
  res.status(200).json({ success: true, data });
}

export async function guestController(req, res) {
  const data = await createGuestSession({ db: resolveDb(req) });
  res.status(201).json({ success: true, data });
}

export async function meController(req, res) {
  const data = await getCurrentUser({
    db: req.prisma,
    user: req.user,
  });
  res.status(200).json({ success: true, data });
}

export async function logoutController(_req, res) {
  res.status(200).json({ success: true, data: { loggedOut: true } });
}

