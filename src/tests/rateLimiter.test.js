import { describe, it, expect, beforeEach, vi } from "vitest";
import { checkRateLimit } from "../lib/rateLimiter.js";

vi.mock("../shared/redis.js", () => {
  const counters = {};
  return {
    default: {
      eval: vi.fn(async (script, numKeys, key, limit, window) => {
        counters[key] = (counters[key] || 0) + 1;
        return counters[key] > limit ? 0 : 1;
      }),
    },
    __counters: counters,
  };
});

import redis from "../shared/redis.js";

describe("Rate Limiter", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    redis.eval.mockImplementation(async (script, numKeys, key, limit, window) => {
      if (!redis.__callCounts) redis.__callCounts = {};
      redis.__callCounts[key] = (redis.__callCounts[key] || 0) + 1;
      return redis.__callCounts[key] > limit ? 0 : 1;
    });
    if (redis.__callCounts) {
      Object.keys(redis.__callCounts).forEach((k) => delete redis.__callCounts[k]);
    }
  });

  it("should allow the first request (returns true)", async () => {
    const result = await checkRateLimit("user_a");
    expect(result).toBe(true);
  });

  it("should allow up to 5 requests for the same user", async () => {
    const results = [];
    for (let i = 0; i < 5; i++) {
      results.push(await checkRateLimit("user_b"));
    }
    expect(results.every(Boolean)).toBe(true);
  });

  it("should block the 6th request (rate limit is 5)", async () => {
    for (let i = 0; i < 5; i++) {
      await checkRateLimit("user_c");
    }
    const blocked = await checkRateLimit("user_c");
    expect(blocked).toBe(false);
  });

  it("should block all requests beyond the limit", async () => {
    for (let i = 0; i < 5; i++) {
      await checkRateLimit("user_d");
    }
    const extra1 = await checkRateLimit("user_d");
    const extra2 = await checkRateLimit("user_d");
    expect(extra1).toBe(false);
    expect(extra2).toBe(false);
  });

  it("should track limits independently per user", async () => {
    for (let i = 0; i < 5; i++) {
      await checkRateLimit("user_e");
    }
    const blockedE = await checkRateLimit("user_e");
    const allowedF = await checkRateLimit("user_f");

    expect(blockedE).toBe(false);
    expect(allowedF).toBe(true);
  });

  it("should call redis.eval with the correct arguments", async () => {
    await checkRateLimit("user_g");
    expect(redis.eval).toHaveBeenCalledWith(
      expect.any(String),
      1,
      "notif:rate:user_g",
      5,
      60
    );
  });

  it("should use the correct key prefix 'notif:rate:'", async () => {
    await checkRateLimit("myuser");
    const [, , key] = redis.eval.mock.calls[0];
    expect(key).toBe("notif:rate:myuser");
  });
});
