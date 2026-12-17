import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { runPipeline } from '../../src/pipeline/runPipeline.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fixturesDir = path.resolve(__dirname, '../fixtures');

/**
 * In-memory Prisma ORM + Supabase Storage mock for fast, deterministic integration tests.
 */
function createMockInfra() {
  const users = [];
  const resumes = [];
  const portfolios = [];
  const files = new Map();

  function matchesWhere(row, where = {}) {
    for (const [k, cond] of Object.entries(where)) {
      if (cond === undefined) continue;
      if (cond !== null && typeof cond === 'object' && !Array.isArray(cond)) {
        if ('not' in cond && row[k] === cond.not) return false;
        if ('in' in cond && !cond.in.includes(row[k])) return false;
        if ('lt' in cond && !(row[k] < cond.lt)) return false;
      } else if (row[k] !== cond) {
        return false;
      }
    }
    return true;
  }

  function applySelect(row, select) {
    if (!select) return structuredClone(row);
    const out = {};
    for (const [k, includeField] of Object.entries(select)) {
      if (includeField) out[k] = structuredClone(row[k]);
    }
    return out;
  }

  const prismaMock = {
    async $queryRaw() {
      return [{ '?column?': 1 }];
    },
    async $executeRaw() {
      return 0;
    },
    async $transaction(ops) {
      return Promise.all(ops);
    },
    user: {
      async findUnique({ where, select }) {
        const row = users.find((u) => matchesWhere(u, where));
        return row ? applySelect(row, select) : null;
      },
      async create({ data, select }) {
        const now = new Date();
        const row = {
          id: data.id || crypto.randomUUID(),
          name: data.name,
          email: data.email,
          passwordHash: data.passwordHash,
          createdAt: now,
          updatedAt: now,
        };
        users.push(row);
        return applySelect(row, select);
      },
      async deleteMany({ where }) {
        let count = 0;
        for (let i = users.length - 1; i >= 0; i -= 1) {
          if (matchesWhere(users[i], where)) {
            users.splice(i, 1);
            count += 1;
          }
        }
        return { count };
      },
    },
    resume: {
      async findUnique({ where, select }) {
        const row = resumes.find((r) => matchesWhere(r, where));
        return row ? applySelect(row, select) : null;
      },
      async findFirst({ where, include, select }) {
        const row = resumes.find((r) => matchesWhere(r, where));
        if (!row) return null;
        const result = applySelect(row, select);
        if (include?.portfolios) {
          let linked = portfolios.filter((p) => p.resumeId === row.id);
          if (include.portfolios.orderBy?.createdAt === 'desc') {
            linked = [...linked].sort((a, b) => b.createdAt - a.createdAt);
          }
          if (include.portfolios.take) {
            linked = linked.slice(0, include.portfolios.take);
          }
          result.portfolios = linked.map((p) => applySelect(p, include.portfolios.select));
        }
        return result;
      },
      async create({ data }) {
        const now = new Date();
        const row = {
          id: data.id || crypto.randomUUID(),
          userId: data.userId,
          storagePath: data.storagePath,
          fileName: data.fileName,
          fileSize: data.fileSize,
          fileHash: data.fileHash,
          pageCount: data.pageCount ?? null,
          status: data.status || 'queued',
          errorCode: data.errorCode ?? null,
          errorMessage: data.errorMessage ?? null,
          rawText: data.rawText ?? null,
          extractedLinks: data.extractedLinks ?? [],
          parser: data.parser ?? null,
          llmModel: data.llmModel ?? null,
          timings: data.timings ?? {},
          createdAt: now,
          updatedAt: now,
        };
        resumes.push(row);
        return structuredClone(row);
      },
      async update({ where, data }) {
        const row = resumes.find((r) => matchesWhere(r, where));
        if (!row) throw new Error('Resume not found');
        Object.assign(row, data, { updatedAt: new Date() });
        return structuredClone(row);
      },
      async deleteMany({ where }) {
        let count = 0;
        for (let i = resumes.length - 1; i >= 0; i -= 1) {
          if (matchesWhere(resumes[i], where)) {
            resumes.splice(i, 1);
            count += 1;
          }
        }
        return { count };
      },
    },
    portfolio: {
      async findFirst({ where, select }) {
        const row = portfolios.find((p) => matchesWhere(p, where));
        return row ? applySelect(row, select) : null;
      },
      async findMany({ where, orderBy }) {
        let list = portfolios.filter((p) => matchesWhere(p, where));
        if (orderBy?.updatedAt === 'desc') {
          list = [...list].sort((a, b) => b.updatedAt - a.updatedAt);
        }
        return list.map((p) => structuredClone(p));
      },
      async create({ data, select }) {
        const now = new Date();
        const row = {
          id: data.id || crypto.randomUUID(),
          userId: data.userId,
          resumeId: data.resumeId ?? null,
          data: data.data,
          meta: data.meta ?? {},
          theme: data.theme || 'minimal',
          accentColor: data.accentColor || '#4f46e5',
          sectionOrder: data.sectionOrder || [
            'about',
            'experience',
            'projects',
            'skills',
            'education',
            'certifications',
            'achievements',
            'contact',
          ],
          hiddenSections: data.hiddenSections || [],
          slug: data.slug ?? null,
          isPublished: data.isPublished ?? false,
          publishedAt: data.publishedAt ?? null,
          viewCount: data.viewCount ?? 0,
          createdAt: now,
          updatedAt: now,
        };
        portfolios.push(row);
        return applySelect(row, select);
      },
      async update({ where, data }) {
        const row = portfolios.find((p) => matchesWhere(p, where));
        if (!row) throw new Error('Portfolio not found');
        if (data.slug) {
          const conflict = portfolios.find((other) => other.id !== row.id && other.slug === data.slug);
          if (conflict) {
            const err = new Error('Unique constraint failed');
            err.code = 'P2002';
            throw err;
          }
        }
        Object.assign(row, data, { updatedAt: new Date() });
        return structuredClone(row);
      },
      async updateMany({ where, data }) {
        let count = 0;
        for (const row of portfolios) {
          if (matchesWhere(row, where)) {
            if (data.viewCount?.increment) {
              row.viewCount += data.viewCount.increment;
            }
            count += 1;
          }
        }
        return { count };
      },
      async deleteMany({ where }) {
        let count = 0;
        for (let i = portfolios.length - 1; i >= 0; i -= 1) {
          if (matchesWhere(portfolios[i], where)) {
            portfolios.splice(i, 1);
            count += 1;
          }
        }
        return { count };
      },
    },
  };

  const storageClient = {
    storage: {
      from(bucket) {
        return {
          async upload(key, buf) {
            files.set(`${bucket}/${key}`, Buffer.from(buf));
            return { data: { path: key }, error: null };
          },
          async download(key) {
            const buf = files.get(`${bucket}/${key}`);
            if (!buf) return { data: null, error: { message: 'Missing file' } };
            return {
              data: {
                async arrayBuffer() {
                  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
                },
              },
              error: null,
            };
          },
          async remove(keys) {
            for (const k of keys) files.delete(`${bucket}/${k}`);
            return { data: keys, error: null };
          },
          async createSignedUrl(key) {
            return {
              data: { signedUrl: `https://mock-storage.local/${bucket}/${key}?sig=123` },
              error: null,
            };
          },
        };
      },
    },
  };

  return { prismaMock, storageClient };
}

describe('API integration tests (Prisma ORM layer)', () => {
  let app;
  let infra;
  let lastJobPromise;

  beforeEach(() => {
    process.env.LLM_MOCK = 'true';
    infra = createMockInfra();
    lastJobPromise = Promise.resolve();

    app = createApp({
      prisma: infra.prismaMock,
      storageClient: infra.storageClient,
      verifyJwt: async (token) => {
        if (token === 'user-1-token') {
          return { id: '11111111-1111-4111-8111-111111111111', email: null, isAnonymous: true };
        }
        if (token === 'user-2-token') {
          return { id: '22222222-2222-4222-8222-222222222222', email: null, isAnonymous: true };
        }
        throw new Error('Invalid token');
      },
      enqueueResume: (resumeId) => {
        lastJobPromise = runPipeline(resumeId, {
          prisma: infra.prismaMock,
          storageClient: infra.storageClient,
        });
        return lastJobPromise;
      },
    });
  });

  it('GET /api/v1/health returns 200 and reports Prisma ORM reachability', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.orm).toBe('prisma');
    expect(res.body.data.dbReachable).toBe(true);
  });

  it('rejects protected routes without Authorization header with 401 envelope', async () => {
    const res = await request(app).get('/api/v1/portfolios');
    expect(res.status).toBe(401);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Missing Bearer token.',
      },
    });
  });

  it('validates uploaded PDF magic bytes and page limit', async () => {
    const noFile = await request(app)
      .post('/api/v1/resumes')
      .set('Authorization', 'Bearer user-1-token');
    expect(noFile.status).toBe(400);
    expect(noFile.body.error.code).toBe('NO_FILE');

    const badPdf = await request(app)
      .post('/api/v1/resumes')
      .set('Authorization', 'Bearer user-1-token')
      .attach('resume', path.join(fixturesDir, 'not-a-pdf.pdf'));
    expect(badPdf.status).toBe(415);
    expect(badPdf.body.error.code).toBe('INVALID_FILE_TYPE');

    const longPdf = await request(app)
      .post('/api/v1/resumes')
      .set('Authorization', 'Bearer user-1-token')
      .attach('resume', path.join(fixturesDir, 'too-many-pages.pdf'));
    expect(longPdf.status).toBe(422);
    expect(longPdf.body.error.code).toBe('TOO_MANY_PAGES');
  });

  it('processes fresher resume end-to-end, deduplicates repeat upload, enforces ownership, and supports publish -> SSR -> unpublish -> export', async () => {
    const uploadRes = await request(app)
      .post('/api/v1/resumes')
      .set('Authorization', 'Bearer user-1-token')
      .attach('resume', path.join(fixturesDir, 'fresher-resume.pdf'));

    expect(uploadRes.status).toBe(202);
    expect(uploadRes.body.data.status).toBe('queued');
    const resumeId = uploadRes.body.data.resumeId;

    await lastJobPromise;

    const statusRes = await request(app)
      .get(`/api/v1/resumes/${resumeId}`)
      .set('Authorization', 'Bearer user-1-token');
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.status).toBe('ready');
    const portfolioId = statusRes.body.data.portfolioId;
    expect(portfolioId).toBeTruthy();

    // Duplicate upload returns 200 with existing portfolioId
    const dupRes = await request(app)
      .post('/api/v1/resumes')
      .set('Authorization', 'Bearer user-1-token')
      .attach('resume', path.join(fixturesDir, 'fresher-resume.pdf'));
    expect(dupRes.status).toBe(200);
    expect(dupRes.body.data.portfolioId).toBe(portfolioId);

    // Other user cannot access user 1's portfolio
    const forbidden = await request(app)
      .get(`/api/v1/portfolios/${portfolioId}`)
      .set('Authorization', 'Bearer user-2-token');
    expect(forbidden.status).toBe(404);

    // Update theme & headline via PATCH
    const portRes = await request(app)
      .get(`/api/v1/portfolios/${portfolioId}`)
      .set('Authorization', 'Bearer user-1-token');
    const patchedData = { ...portRes.body.data.data, headline: 'Staff Full Stack Builder' };

    const patchRes = await request(app)
      .patch(`/api/v1/portfolios/${portfolioId}`)
      .set('Authorization', 'Bearer user-1-token')
      .send({ theme: 'developer', data: patchedData });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.theme).toBe('developer');

    // Slug availability & publish
    const availRes = await request(app)
      .get('/api/v1/portfolios/slug-available?slug=aarav-mehta')
      .set('Authorization', 'Bearer user-1-token');
    expect(availRes.status).toBe(200);
    expect(availRes.body.data.available).toBe(true);

    const pubRes = await request(app)
      .post(`/api/v1/portfolios/${portfolioId}/publish`)
      .set('Authorization', 'Bearer user-1-token')
      .send({ slug: 'aarav-mehta' });
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.data.is_published).toBe(true);

    // Public SSR HTML page
    const ssrRes = await request(app).get('/p/aarav-mehta');
    expect(ssrRes.status).toBe(200);
    expect(ssrRes.headers['content-type']).toContain('text/html');
    expect(ssrRes.headers['content-security-policy']).toContain("default-src 'none'");
    expect(ssrRes.text).toContain('Staff Full Stack Builder');

    // Export ZIP
    const zipRes = await request(app)
      .get(`/api/v1/portfolios/${portfolioId}/export`)
      .set('Authorization', 'Bearer user-1-token');
    expect(zipRes.status).toBe(200);
    expect(zipRes.headers['content-type']).toContain('application/zip');

    // Unpublish -> 404 HTML
    const unpubRes = await request(app)
      .delete(`/api/v1/portfolios/${portfolioId}/publish`)
      .set('Authorization', 'Bearer user-1-token');
    expect(unpubRes.status).toBe(200);

    const notFoundSsr = await request(app).get('/p/aarav-mehta');
    expect(notFoundSsr.status).toBe(404);
    expect(notFoundSsr.text).toContain('Portfolio not found');
  });

  it('supports signup -> duplicate email rejection -> login -> me -> logout', async () => {
    const authApp = createApp({
      prisma: infra.prismaMock,
      storageClient: infra.storageClient,
    });

    const signupRes = await request(authApp).post('/api/v1/auth/signup').send({
      name: 'Priya Nair',
      email: 'priya@example.com',
      password: 'password123',
    });
    expect(signupRes.status).toBe(201);
    expect(signupRes.body.data.user.email).toBe('priya@example.com');
    expect(signupRes.body.data.token).toBeTruthy();

    const dupRes = await request(authApp).post('/api/v1/auth/signup').send({
      name: 'Priya Nair',
      email: 'priya@example.com',
      password: 'password123',
    });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error.code).toBe('EMAIL_TAKEN');

    const badLogin = await request(authApp).post('/api/v1/auth/login').send({
      email: 'priya@example.com',
      password: 'wrong-password',
    });
    expect(badLogin.status).toBe(401);
    expect(badLogin.body.error.code).toBe('INVALID_CREDENTIALS');

    const loginRes = await request(authApp).post('/api/v1/auth/login').send({
      email: 'priya@example.com',
      password: 'password123',
    });
    expect(loginRes.status).toBe(200);
    const token = loginRes.body.data.token;

    const meRes = await request(authApp)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.name).toBe('Priya Nair');

    const logoutRes = await request(authApp).post('/api/v1/auth/logout');
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.data.loggedOut).toBe(true);

    const guestRes = await request(authApp).post('/api/v1/auth/guest');
    expect(guestRes.status).toBe(201);
    expect(guestRes.body.data.user.isGuest).toBe(true);
    expect(guestRes.body.data.token).toBeTruthy();

    const guestMeRes = await request(authApp)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${guestRes.body.data.token}`);
    expect(guestMeRes.status).toBe(200);
    expect(guestMeRes.body.data.isGuest).toBe(true);
  });

  it('marks image-only PDF as failed with NO_EXTRACTABLE_TEXT', async () => {
    const uploadRes = await request(app)
      .post('/api/v1/resumes')
      .set('Authorization', 'Bearer user-1-token')
      .attach('resume', path.join(fixturesDir, 'image-only.pdf'));
    expect(uploadRes.status).toBe(202);
    await lastJobPromise;

    const statusRes = await request(app)
      .get(`/api/v1/resumes/${uploadRes.body.data.resumeId}`)
      .set('Authorization', 'Bearer user-1-token');
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.status).toBe('failed');
    expect(statusRes.body.data.error_code).toBe('NO_EXTRACTABLE_TEXT');
  });
});
