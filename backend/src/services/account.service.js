import { adminClient } from '../lib/supabase.js';
import { ERROR_CODES } from '../shared/schemas/errors.js';
import { AppError } from '../utils/AppError.js';

/**
 * Deletes all user data: private storage PDFs, Postgres rows via Prisma transaction,
 * and the Supabase auth account.
 */
export async function deleteAllMyData({ user, db, admin }) {
  const svcAdmin = admin || adminClient;

  // 1. Delete user's storage objects under `resumes/<userId>/`
  if (svcAdmin?.storage) {
    const { data: files } = await svcAdmin.storage.from('resumes').list(user.id, { limit: 100 });
    if (files?.length) {
      const paths = files.map((f) => `${user.id}/${f.name}`);
      await svcAdmin.storage.from('resumes').remove(paths);
    }
  }

  // 2. Delete DB rows atomically via Prisma transaction
  await db.$transaction([
    db.portfolio.deleteMany({ where: { userId: user.id } }),
    db.resume.deleteMany({ where: { userId: user.id } }),
    ...(db.user?.deleteMany ? [db.user.deleteMany({ where: { id: user.id } })] : []),
  ]);

  // 3. Delete auth user via Supabase admin client
  if (svcAdmin?.auth?.admin) {
    const { error: authErr } = await svcAdmin.auth.admin.deleteUser(user.id);
    if (authErr) {
      throw new AppError(ERROR_CODES.INTERNAL_ERROR, 'Failed to delete auth account.');
    }
  }

  return { deleted: true };
}
