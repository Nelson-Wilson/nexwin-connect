/**
 * Environment access in one place.
 *
 * Next.js inlines `NEXT_PUBLIC_*` variables at build time, so these constants
 * are safe to import from both client and server components.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const IS_PROD = process.env.NODE_ENV === 'production';
export const IS_SUPABASE_CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
