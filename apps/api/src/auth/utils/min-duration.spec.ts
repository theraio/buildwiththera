import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { withMinimumDuration } from "./min-duration.ts";

describe("withMinimumDuration", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  async function settleAt(
    work: () => Promise<unknown>,
    floor: number,
    onSlow?: (elapsedMs: number) => void,
  ) {
    let settledAt: number | null = null;
    const started = Date.now();
    const result = withMinimumDuration(floor, work, onSlow).then(
      (value) => value,
      (error: unknown) => error,
    );
    void result.then(() => (settledAt = Date.now() - started));
    // Step the clock in 10 ms ticks, so the moment it settles is visible.
    for (
      let elapsed = 0;
      elapsed < floor * 2 && settledAt === null;
      elapsed += 10
    ) {
      await vi.advanceTimersByTimeAsync(10);
    }
    return { settledAt, value: await result };
  }

  it("holds a fast answer until the floor", async () => {
    const { settledAt, value } = await settleAt(async () => "fast", 300);

    expect(value).toBe("fast");
    expect(settledAt).toBe(300);
  });

  it("holds a fast failure until the floor too, then rethrows it", async () => {
    const boom = new Error("boom");
    const { settledAt, value } = await settleAt(async () => {
      throw boom;
    }, 300);

    expect(value).toBe(boom);
    expect(settledAt).toBe(300);
  });

  it("adds nothing to an answer that is already slower than the floor", async () => {
    const { settledAt } = await settleAt(
      () => new Promise((resolve) => setTimeout(() => resolve("slow"), 500)),
      300,
    );

    expect(settledAt).toBe(500);
  });

  it("reports an answer that took longer than the floor, and only then", async () => {
    const onSlow = vi.fn();

    await settleAt(async () => "fast", 300, onSlow);
    expect(onSlow).not.toHaveBeenCalled();

    await settleAt(
      () => new Promise((resolve) => setTimeout(() => resolve("slow"), 500)),
      300,
      onSlow,
    );
    expect(onSlow).toHaveBeenCalledWith(500);
  });
});
