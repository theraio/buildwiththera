import type { Hono } from "hono";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Database } from "../db/client.ts";
import { createApp } from "../server.ts";
import { appRouter } from "./root-router.ts";
import { createCallerFactory } from "./trpc.ts";
import type { Context } from "./types.ts";

// Skip the real connection (and its startup ping) in specs.
vi.mock("../db/client.ts", () => ({
  createDatabase: async () => ({}) as Database,
}));

const createCaller = createCallerFactory(appRouter);

const context: Context = { db: {} as Database, resHeaders: new Headers() };

describe("health.ping", () => {
  it("responds ok", async () => {
    const result = await createCaller(context).health.ping();

    expect(result.status).toBe("ok");
    expect(typeof result.timestamp).toBe("string");
  });
});

describe("me.get", () => {
  it("returns no user until auth lands", async () => {
    expect(await createCaller(context).me.get()).toEqual({ user: null });
  });
});

describe("over HTTP", () => {
  let app: Hono;

  beforeAll(async () => {
    app = await createApp();
  });

  it("answers GET /trpc/health.ping as plain JSON", async () => {
    const res = await app.request("/trpc/health.ping");
    const body = (await res.json()) as {
      result: { data: { status: string } };
    };

    expect(res.status).toBe(200);
    expect(body.result.data.status).toBe("ok");
  });

  it("answers a batch of procedures", async () => {
    const res = await app.request(
      "/trpc/health.ping,me.get?batch=1&input=%7B%7D",
    );

    expect(await res.json()).toHaveLength(2);
  });

  it("returns 404 for an unknown procedure, with no stack trace", async () => {
    const res = await app.request("/trpc/nope.nothing");
    const body = (await res.json()) as {
      error: { data: { stack?: string } };
    };

    expect(res.status).toBe(404);
    expect(body.error.data.stack).toBeUndefined();
  });
});
