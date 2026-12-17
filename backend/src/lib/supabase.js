import { createClient } from '@supabase/supabase-js';
import { env, isSupabaseConfigured } from '../config/env.js';

const clientOptions = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
};

/**
 * Service-role Supabase client for background worker & storage operations only.
 * Never exposed to the browser or used in place of user RLS checks for user-triggered queries.
 */
export const adminClient = isSupabaseConfigured()
  ? createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, clientOptions)
  : null;

/**
 * Anon Supabase client for public queries (published portfolios / view counter RPC).
 */
export const publicClient =
  env.SUPABASE_URL && env.SUPABASE_ANON_KEY
    ? createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, clientOptions)
    : null;

/**
 * Creates a per-request Supabase client scoped to the caller's JWT so Postgres RLS
 * enforces row ownership even if application code misses a filter.
 * @param {string} jwt
 * @returns {import('@supabase/supabase-js').SupabaseClient | null}
 */
export function clientForUser(jwt) {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !jwt) {
    return null;
  }

  return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    ...clientOptions,
    global: {
      headers: {
        Authorization: `Bearer ${jwt}`,
      },
    },
  });
}

