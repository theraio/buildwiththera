import { describe, expect, it } from "vitest";
import { createRateLimiter } from "./rate-limit.ts";

describe("createRateLimiter", () => {
  it("allows up to the limit within a window, then blocks", () => {
    const limiter = createRateLimiter(60_000, () => 0);

    const results = Array.from({ length: 4 }, () => limiter.consume("ip", 3));

    expect(results.map((result) => result.allowed)).toEqual([
      true,
      true,
      true,
      false,
    ]);
    expect(results[3]!.retryAfterSeconds).toBe(60);
  });

  it("counts each key separately", () => {
    const limiter = createRateLimiter(60_000, () => 0);
    limiter.consume("a", 1);

    expect(limiter.consume("a", 1).allowed).toBe(false);
    expect(limiter.consume("b", 1).allowed).toBe(true);
  });

  it("starts a new window once the old one expires", () => {
    let time = 0;
    const limiter = createRateLimiter(60_000, () => time);
    limiter.consume("ip", 1);
    expect(limiter.consume("ip", 1).allowed).toBe(false);

    time = 60_000;

    expect(limiter.consume("ip", 1)).toEqual({
      allowed: true,
      retryAfterSeconds: 60,
    });
  });
});
