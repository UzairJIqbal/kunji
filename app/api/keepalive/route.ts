import { createHash, timingSafeEqual } from "node:crypto";
import { connection } from "next/server";
import { z } from "zod";
import { pingDatabase } from "@/lib/data/keepalive";
import { keepaliveSecret } from "@/lib/env";

const keySchema = z.string().min(1);

// Hashing both sides first gives timingSafeEqual equal-length inputs, so the
// comparison leaks neither the secret nor its length.
function matchesSecret(key: string): boolean {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(key), digest(keepaliveSecret()));
}

function reply(body: object, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

// Pinged by an outside cron so the free database never pauses for inactivity.
// connection() makes every request run afresh: under cacheComponents a GET
// that reads no request data could otherwise be prerendered once at build.
export async function GET(request: Request) {
  await connection();

  const key = keySchema.safeParse(new URL(request.url).searchParams.get("key"));
  if (!key.success || !matchesSecret(key.data)) return reply({ ok: false }, 401);

  if (!(await pingDatabase())) return reply({ ok: false }, 500);
  return reply({ ok: true, db: "supabase", at: new Date().toISOString() }, 200);
}
