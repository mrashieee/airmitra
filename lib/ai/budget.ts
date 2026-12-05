import { redisClient } from "@/lib/redis";

const DEFAULT_BUDGET = 1000;
const FALLBACK = new Map<string, number>();

function dailyBudget(): number {
  const raw = process.env.GEMINI_DAILY_CALL_BUDGET;
  if (raw === undefined || raw === "") return DEFAULT_BUDGET;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : DEFAULT_BUDGET;
}

function dayKey(): string {
  return `airmitra:gemini:calls:${new Date().toISOString().slice(0, 10)}`;
}

/**
 * Counts one Gemini call and returns false once the daily ceiling is reached.
 * With Upstash configured the counter is global; without it, the fallback is
 * per-instance so local development still works.
 */
export async function canCallGemini(): Promise<boolean> {
  const limit = dailyBudget();
  const key = dayKey();
  const redis = redisClient();

  if (redis) {
    try {
      const count = await redis.incr(key);
      if (count === 1) await redis.expire(key, 2 * 24 * 60 * 60);
      return count <= limit;
    } catch {
      // Fall through to the local counter if Redis is unreachable.
    }
  }

  const count = (FALLBACK.get(key) ?? 0) + 1;
  FALLBACK.set(key, count);

  if (FALLBACK.size > 7) {
    for (const existing of FALLBACK.keys()) {
      if (existing !== key) FALLBACK.delete(existing);
    }
  }

  return count <= limit;
}
