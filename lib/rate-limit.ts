import { db } from "@/lib/db";
import { rateLimits } from "@/lib/db/schema";
import { sql } from "drizzle-orm";

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
}

export function getClientIp(req: Request): string {
  if ("ip" in req && typeof (req as any).ip === "string") return (req as any).ip;
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const ip = xff.split(",")[0]?.trim();
    if (ip) return ip;
  }
  return req.headers.get("x-real-ip") ?? "127.0.0.1";
}

export async function rateLimit(
  key: string,
  limit: number,
  durationMs: number,
): Promise<RateLimitResult> {
  const now = new Date();
  const resetAt = new Date(now.getTime() + durationMs);

  // Upsert: if key doesn't exist or window expired → reset to count 1.
  // If within window → increment. Returns the current row.
  const rows = await db.execute(sql`
    INSERT INTO rate_limits (key, count, reset_at)
    VALUES (${key}, 1, ${resetAt.toISOString()})
    ON CONFLICT (key) DO UPDATE SET
      count   = CASE WHEN rate_limits.reset_at <= NOW() THEN 1 ELSE rate_limits.count + 1 END,
      reset_at = CASE WHEN rate_limits.reset_at <= NOW() THEN ${resetAt.toISOString()} ELSE rate_limits.reset_at END
    RETURNING count, reset_at
  `);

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
