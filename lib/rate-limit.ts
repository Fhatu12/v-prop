type RateLimitBucket = {
  count: number;
  windowStart: number;
};

type RateLimitInput = {
  key: string;
  limit: number;
  windowMs: number;
};

type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
};

const rateLimitBuckets = new Map<string, RateLimitBucket>();

function cleanupBuckets(now: number, windowMs: number): void {
  for (const [bucketKey, bucket] of rateLimitBuckets.entries()) {
    if (now - bucket.windowStart > windowMs) {
      rateLimitBuckets.delete(bucketKey);
    }
  }
}

// Best-effort in-memory limiter. This does not synchronize across instances.
export function checkRateLimit(input: RateLimitInput): RateLimitResult {
  const now = Date.now();
  cleanupBuckets(now, input.windowMs);

  const currentBucket = rateLimitBuckets.get(input.key);
  if (!currentBucket || now - currentBucket.windowStart >= input.windowMs) {
    rateLimitBuckets.set(input.key, { count: 1, windowStart: now });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (currentBucket.count >= input.limit) {
    const retryAfterMs = input.windowMs - (now - currentBucket.windowStart);
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)),
    };
  }

  currentBucket.count += 1;
  rateLimitBuckets.set(input.key, currentBucket);
  return { allowed: true, retryAfterSeconds: 0 };
}
