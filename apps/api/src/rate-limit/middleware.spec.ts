import { Hono } from "hono";
import { describe, expect, it, vi } from "vitest";
import { createRateLimitMiddleware } from "./middleware.ts";
import { createRateLimiter } from "./rate-limit.ts";

function createApp(limit: number) {
  const handler = vi.fn(() => new Response("ok"));
  const app = new Hono();
  app.use(
    "/*",
    createRateLimitMiddleware(createRateLimiter(), "requests", limit),
  );
  app.all("/*", handler);
  return { app, handler };
}

const from = (ip: string) => ({ headers: { "x-forwarded-for": ip } });

describe("createRateLimitMiddleware", () => {
  it("answers 429 with Retry-After once over the limit, without reaching the handler", async () => {
    const { app, handler } = createApp(2);

    await app.request("/", from("192.0.2.1"));
    await app.request("/", from("192.0.2.1"));
    const res = await app.request("/", from("192.0.2.1"));

    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toMatch(/^\d+$/);
    expect(await res.json()).toEqual({ error: "common.tooManyRequests" });
    expect(handler).toHaveBeenCalledTimes(2);
  });

  it("counts each client IP separately", async () => {
    const { app } = createApp(1);

    await app.request("/", from("192.0.2.1"));

    expect((await app.request("/", from("192.0.2.1"))).status).toBe(429);
    expect((await app.request("/", from("192.0.2.2"))).status).toBe(200);
  });
});
