import { createClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/config/env";

/**
 * Supabase admin client dengan service_role key.
 * HANYA untuk operasi server tepercaya yang bypass RLS (ingestion, cleanup).
 * JANGAN pernah kirim ke klien atau expose lewat API tanpa validasi ketat.
 */

let adminClient: ReturnType<typeof createClient> | undefined;

export function getAdminClient() {
  if (!adminClient) {
    const env = getServerEnv();
    adminClient = createClient(
      env.NEXT_PUBLIC_SUPABASE_URL,
      env.SUPABASE_SERVICE_ROLE_KEY,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );
  }
  return adminClient;
}
