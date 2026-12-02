import "server-only";

import { createPublicSupabase } from "@/lib/supabase/public";

// A real query against Postgres, so Supabase counts the project as active.
// Read as the public with the publishable key: anon may already select
// products, so this needs no service key. Deliberately not cached, or the
// ping would answer from Next's cache and the database would still pause.
// Zero rows is still a query; only a failed one counts as down.
export async function pingDatabase(): Promise<boolean> {
  try {
    const { error } = await createPublicSupabase().from("products").select("id").limit(1);
    return !error;
  } catch {
    return false;
  }
}
