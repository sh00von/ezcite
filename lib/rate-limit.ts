import "server-only";
import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
}

/**
 * Best-effort client IP that a caller cannot trivially forge.
 *
 * The left-most X-Forwarded-For entry is whatever the client sent, so trusting
 * it lets anyone rotate a fake IP per request and bypass every per-IP limit.
 * Instead prefer headers set by the hosting edge (Vercel overwrites these), then
 * the right-most X-Forwarded-For hop (appended by the nearest proxy, not the
 * client).
 *
 * IPv6 addresses are bucketed to their /64 prefix: a single subscriber usually
 * controls a whole /64, so per-address limits would be free to evade.
 */
export function getClientIp(req: Request): string {
  const h = req.headers;
  const candidate =
    h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip")?.trim() ||
    h
      .get("x-forwarded-for")
      ?.split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .pop() ||
    "unknown";
  return normaliseIp(candidate);
}

function normaliseIp(ip: string): string {
  const v4mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (v4mapped) return v4mapped[1];
  if (ip.includes(":")) {
    const groups = ip.toLowerCase().split(":");
    return `${groups.slice(0, 4).join(":")}::/64`;
  }
  return ip.slice(0, 64);
}

/**
 * Fixed-window counter in Postgres. The upsert is a single atomic statement, so
 * concurrent requests can't all slip under the limit.
 */
export async function rateLimit(
  key: string,
  limit: number,
  durationMs: number,
): Promise<RateLimitResult> {
  const now = new Date();
  const resetAt = new Date(now.getTime() + durationMs);

  const rows = await db.execute(sql`
    INSERT INTO rate_limits (key, count, reset_at)
    VALUES (${key}, 1, ${resetAt.toISOString()})
    ON CONFLICT (key) DO UPDATE SET
      count   = CASE WHEN rate_limits.reset_at <= NOW() THEN 1 ELSE rate_limits.count + 1 END,
      reset_at = CASE WHEN rate_limits.reset_at <= NOW() THEN ${resetAt.toISOString()} ELSE rate_limits.reset_at END
    RETURNING count, reset_at
  `);

  // Occasionally purge expired windows so spoofed or one-off keys can't grow
  // the table without bound.
  if (Math.random() < 0.01) {
    db.execute(
      sql`DELETE FROM rate_limits WHERE reset_at < NOW() - INTERVAL '1 day'`,
    ).catch(() => {});
  }

  const row = (rows as unknown as Array<{ count: number; reset_at: Date }>)[0];
  const count = Number(row.count);
  const reset = new Date(row.reset_at).getTime();

  return {
    success: count <= limit,
    limit,
    remaining: Math.max(0, limit - count),
    reset,
  };
}

/**
 * Apply several limits at once; returns a ready 429 response for the first one
 * exceeded, or null when the request may proceed.
 */
export async function enforceLimits(
  limits: { key: string; limit: number; windowMs: number; message: string }[],
): Promise<NextResponse | null> {
  const results = await Promise.all(
    limits.map((l) => rateLimit(l.key, l.limit, l.windowMs)),
  );
  const hit = results.findIndex((r) => !r.success);
  if (hit === -1) return null;
  const retryAfter = Math.max(
    1,
    Math.ceil((results[hit].reset - Date.now()) / 1000),
  );
  return NextResponse.json(
    { error: limits[hit].message },
    { status: 429, headers: { "Retry-After": String(retryAfter) } },
  );
}

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
