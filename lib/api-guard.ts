import type { NextRequest } from "next/server";
import { Ratelimit } from "@upstash/ratelimit";
import { redisClient } from "@/lib/redis";

const MAX_BODY_BYTES = 64 * 1024;
const BUCKETS = new Map<string, { count: number; reset: number }>();

const limiters = new Map<string, Ratelimit>();

function clientKey(request: NextRequest): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  return "anonymous";
}

function durableLimiter(
  scope: string,
  limit: number,
  windowMs: number,
): Ratelimit | null {
  const redis = redisClient();
  if (!redis) return null;

  const windowSeconds = Math.max(1, Math.ceil(windowMs / 1000));
  const key = `${scope}:${limit}:${windowSeconds}`;
  let instance = limiters.get(key);

  if (!instance) {
    instance = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(
        limit,
        `${windowSeconds} s` as `${number} s`,
      ),
      prefix: `airmitra:rl:${scope}`,
      analytics: false,
    });
    limiters.set(key, instance);
  }

  return instance;
}

function memoryRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { ok: true } | { ok: false; retryAfter: number } {
  const now = Date.now();
  let bucket = BUCKETS.get(key);

  if (!bucket || bucket.reset <= now) {
    bucket = { count: 0, reset: now + windowMs };
    BUCKETS.set(key, bucket);

    if (BUCKETS.size > 2_000) {
      for (const [entryKey, entry] of BUCKETS) {
        if (entry.reset <= now) BUCKETS.delete(entryKey);
      }
    }
  }

  bucket.count += 1;
  if (bucket.count > limit) {
    return {
      ok: false,
      retryAfter: Math.max(1, Math.ceil((bucket.reset - now) / 1000)),
    };
  }

  return { ok: true };
}

/**
 * Shared sliding-window rate limit when Upstash is configured; an in-memory
 * bucket otherwise. The fallback keeps local development working and prevents
 * a Redis outage from taking the API down.
 */
export async function rateLimit(
  scope: string,
  request: NextRequest,
  limit: number,
  windowMs: number,
): Promise<{ ok: true } | { ok: false; retryAfter: number }> {
  const key = `${scope}:${clientKey(request)}`;
  const limiter = durableLimiter(scope, limit, windowMs);

  if (limiter) {
    try {
      const { success, reset } = await limiter.limit(clientKey(request));
      if (success) return { ok: true };
      return {
        ok: false,
        retryAfter: Math.max(
          1,
          Math.ceil(((reset ?? Date.now() + windowMs) - Date.now()) / 1000),
        ),
      };
    } catch {
      // Fall back to the local bucket if Redis is unreachable.
    }
  }

  return memoryRateLimit(key, limit, windowMs);
}

export function limited(retryAfter: number): Response {
  return Response.json(
    { error: "Too many requests. Try again shortly." },
    { status: 429, headers: { "Retry-After": String(retryAfter) } },
  );
}

export async function readJson<T>(
  request: NextRequest,
): Promise<{ data: T } | { error: Response }> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    return {
      error: Response.json({ error: "Payload too large" }, { status: 413 }),
    };
  }

  let text: string;
  try {
    text = await request.text();
  } catch {
    return {
      error: Response.json({ error: "Invalid request" }, { status: 400 }),
    };
  }

  if (text.length > MAX_BODY_BYTES) {
    return {
      error: Response.json({ error: "Payload too large" }, { status: 413 }),
    };
  }

  try {
    return { data: JSON.parse(text) as T };
  } catch {
    return {
      error: Response.json({ error: "Invalid JSON" }, { status: 400 }),
    };
  }
}

/** Plain text from users: strip control characters and cap the length. */
export function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

/** Coordinates inside India, with a small buffer. */
export function indiaCoords(
  lat: unknown,
  lon: unknown,
): { lat: number; lon: number } | null {
  const latitude = Number(lat);
  const longitude = Number(lon);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (latitude < 5 || latitude > 39 || longitude < 67 || longitude > 99) {
    return null;
  }
  return { lat: latitude, lon: longitude };
}
