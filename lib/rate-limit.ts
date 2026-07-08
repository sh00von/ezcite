interface RateLimitEntry {
  count: number;
  resetTime: number;
}

const cache = new Map<string, RateLimitEntry>();

// Prevent memory leaks in long-running processes by clearing expired entries periodically.
if (typeof globalThis !== "undefined") {
  const globalObj = globalThis as any;
  if (!globalObj.__rateLimitCleanupActive) {
    globalObj.__rateLimitCleanupActive = true;
    setInterval(() => {
      const now = Date.now();
      for (const [key, entry] of cache.entries()) {
        if (now > entry.resetTime) {
          cache.delete(key);
        }
      }
    }, 60 * 1000).unref?.();
  }
}

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
}

/**
 * Resolves the client IP address from the request headers.
 */
export function getClientIp(req: Request): string {
  // Check for NextRequest-specific ip property
  if ("ip" in req && typeof (req as any).ip === "string") {
    return (req as any).ip;
  }
  const xForwardedFor = req.headers.get("x-forwarded-for");
  if (xForwardedFor) {
    const ip = xForwardedFor.split(",")[0]?.trim();
    if (ip) return ip;
  }
  const xRealIp = req.headers.get("x-real-ip");
  if (xRealIp) return xRealIp;

  return "127.0.0.1";
}

/**
 * Evaluates rate limit for a given key.
 *
 * @param key The identifier to limit (e.g. client IP + endpoint path)
 * @param limit Maximum number of requests allowed in the duration window
 * @param durationMs Time window duration in milliseconds
 */
export function rateLimit(
  key: string,
  limit: number,
  durationMs: number,
): RateLimitResult {
  const now = Date.now();
  const entry = cache.get(key);

  if (!entry || now > entry.resetTime) {
    const newEntry = {
      count: 1,
      resetTime: now + durationMs,
    };
    cache.set(key, newEntry);
    return {
      success: true,
      limit,
      remaining: limit - 1,
      reset: newEntry.resetTime,
    };
  }

  if (entry.count >= limit) {
    return {
      success: false,
      limit,
      remaining: 0,
      reset: entry.resetTime,
    };
  }

  entry.count += 1;
  return {
    success: true,
    limit,
    remaining: limit - entry.count,
    reset: entry.resetTime,
  };
}
