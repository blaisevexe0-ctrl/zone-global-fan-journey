/**
 * Public Supabase connection details for server-side helpers.
 *
 * These mirror the values already shipped to the browser in `client.ts`
 * (the publishable key is a public key, safe to expose). Server middleware
 * falls back to them so SSR keeps working when SUPABASE_URL /
 * SUPABASE_PUBLISHABLE_KEY are not present in the runtime environment.
 */
export const FALLBACK_SUPABASE_URL = "https://hrvgebrtwfuhshdrlalf.supabase.co";
export const FALLBACK_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_553HGjPLWJT5OYmcRzAMMQ_DyXaYMz2";
