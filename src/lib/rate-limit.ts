/**
 * Minimal sliding-window rate limiter. Good enough for a single server
 * instance / demo deployment. In a multi-instance production deployment,
 * swap the Map below for Upstash Redis (`@upstash/ratelimit`) — the
 * `checkRateLimit()` call signature can stay identical.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, limit = 10, windowMs = 60_000) {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1 };
  }

  if (bucket.count >= limit) {
    return { allowed: false, remaining: 0, retryAfterMs: bucket.resetAt - now };
  }

  bucket.count += 1;
  return { allowed: true, remaining: limit - bucket.count };
}
