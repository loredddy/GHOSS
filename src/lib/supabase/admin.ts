import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Admin client using the service-role key, which bypasses Row Level
 * Security entirely. ONLY used by the fetch job (scripts/fetch-issues.ts)
 * — never import this in anything that ships to the browser, and never
 * expose SUPABASE_SERVICE_ROLE_KEY via a NEXT_PUBLIC_ env var.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must both be set " +
        "to run the fetch job. Check .env.local."
    );
  }

  return createSupabaseClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
