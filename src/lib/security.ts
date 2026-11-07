import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { lt, sql } from "drizzle-orm";
import { db, bookingEvents, rateLimits } from "@/db";

/** Client IP as reported by Vercel's edge (falls back to "local" in dev). */
export async function clientIp() {
  const h = await headers();
  return (
    h.get("x-real-ip") ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local"
  );
}

/** Hash identifiers so raw IPs/emails aren't stored in the rate-limit table. */
const hashKey = (k: string) => createHash("sha256").update(k).digest("base64url").slice(0, 32);

/**
 * Fixed-window counter stored in Postgres (serverless instances share no memory).
 * Returns true when the action is allowed.
 */
export async function rateLimit(bucket: string, id: string, limit: number, windowSec: number) {
  const key = `${bucket}:${hashKey(id)}`;
  const resetAt = new Date(Date.now() + windowSec * 1000);
  const [row] = await db
    .insert(rateLimits)
    .values({ key, count: 1, resetAt })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.resetAt} < now() then 1 else ${rateLimits.count} + 1 end`,
        resetAt: sql`case when ${rateLimits.resetAt} < now() then excluded.reset_at else ${rateLimits.resetAt} end`,
      },
    })
    .returning({ count: rateLimits.count, resetAt: rateLimits.resetAt });
  return { ok: row.count <= limit, retryAfterMin: Math.ceil((+row.resetAt - Date.now()) / 60000) };
}

export async function purgeRateLimits() {
  await db.delete(rateLimits).where(lt(rateLimits.resetAt, new Date()));
}

type Executor = Pick<typeof db, "insert">;

export async function logEvent(
  bookingId: string,
  action: string,
  actor: string,
  note?: string | null,
  q: Executor = db,
) {
  await q.insert(bookingEvents).values({ bookingId, action, actor, note: note || null });
}
