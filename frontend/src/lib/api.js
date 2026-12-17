import { ensureAnonymousSession } from './supabase';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const AUTH_TOKEN_KEY = 'portfolify_auth_token';
let inMemoryGuestToken = '';

export class ApiError extends Error {
  constructor(code, message, status, details) {
    super(message || 'Request failed');
    this.name = 'ApiError';
    this.code = code || 'INTERNAL_ERROR';
    this.status = status || 500;
    this.details = details;
  }
}

export function getStoredAuthToken() {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredAuthToken(token) {
  try {
    if (token) localStorage.setItem(AUTH_TOKEN_KEY, token);
    else localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export function setGuestAuthToken(token) {
  inMemoryGuestToken = token || '';
}

export function getAnyAuthToken() {
  return getStoredAuthToken() || inMemoryGuestToken;
}

async function apiFetch(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (!options.skipAuth) {
    const token = getAnyAuthToken() || (await ensureAnonymousSession());
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (options.rawResponse) {
    if (!res.ok) {
      const json = await res.json().catch(() => null);
      throw new ApiError(
        json?.error?.code,
        json?.error?.message || `HTTP ${res.status}`,
        res.status,
        json?.error?.details
      );
    }
    return res;
  }

  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    throw new ApiError(
      json?.error?.code,
      json?.error?.message || `Request failed (${res.status})`,
      res.status,
      json?.error?.details
    );
  }

  return json.data;
}

export async function signupApi({ name, email, password }) {
  return apiFetch('/api/v1/auth/signup', {
    method: 'POST',
    skipAuth: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });
}

export async function loginApi({ email, password }) {
  return apiFetch('/api/v1/auth/login', {
    method: 'POST',
    skipAuth: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
}

export async function guestSessionApi() {
  return apiFetch('/api/v1/auth/guest', {
    method: 'POST',
    skipAuth: true,
  });
}

export async function getMeApi() {
  return apiFetch('/api/v1/auth/me');
}

export async function logoutApi() {
  return apiFetch('/api/v1/auth/logout', { method: 'POST', skipAuth: true }).catch(() => {});
}

export async function uploadResumePdf(file) {
  const form = new FormData();
  form.append('resume', file);
  return apiFetch('/api/v1/resumes', {
    method: 'POST',
    body: form,
  });
}

export async function getResumeStatus(resumeId) {
  return apiFetch(`/api/v1/resumes/${encodeURIComponent(resumeId)}`);
}

export async function retryResume(resumeId) {
  return apiFetch(`/api/v1/resumes/${encodeURIComponent(resumeId)}/retry`, {
    method: 'POST',
  });
}

export async function getPortfolioById(portfolioId) {
  return apiFetch(`/api/v1/portfolios/${encodeURIComponent(portfolioId)}`);
}

export async function listMyPortfolios() {
  return apiFetch('/api/v1/portfolios');
}

export async function patchPortfolioById(portfolioId, patch) {
  return apiFetch(`/api/v1/portfolios/${encodeURIComponent(portfolioId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
}

export async function checkSlugAvailable(slug, excludeId) {
  const qs = new URLSearchParams({ slug });
  if (excludeId) qs.set('excludeId', excludeId);
  return apiFetch(`/api/v1/portfolios/slug-available?${qs.toString()}`);
}

export async function publishPortfolioById(portfolioId, slug) {
  return apiFetch(`/api/v1/portfolios/${encodeURIComponent(portfolioId)}/publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slug }),
  });
}

export async function unpublishPortfolioById(portfolioId) {
  return apiFetch(`/api/v1/portfolios/${encodeURIComponent(portfolioId)}/publish`, {
    method: 'DELETE',
  });
}

export async function downloadPortfolioZip(portfolioId, fallbackName = 'portfolio.zip') {
  const res = await apiFetch(`/api/v1/portfolios/${encodeURIComponent(portfolioId)}/export`, {
    rawResponse: true,
  });
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fallbackName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function getPublicPortfolio(slug) {
  return apiFetch(`/api/v1/public/portfolios/${encodeURIComponent(slug)}`, {
    skipAuth: true,
  });
}

export function getPublicPortfolioPageUrl(slug) {
  return `${API_BASE}/p/${encodeURIComponent(slug)}`;
}
