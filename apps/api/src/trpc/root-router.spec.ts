import type { Hono } from "hono";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Database } from "../db/client.ts";
import { createApp } from "../server.ts";
import { appRouter } from "./root-router.ts";
import { RATE_LIMITS } from "../rate-limit/constants.ts";
import { createCallerFactory } from "./trpc.ts";
import type { Context } from "./types.ts";

// Skip the real connection (and its startup ping) in specs.
vi.mock("../db/client.ts", () => ({
  createDatabase: async () => ({}) as Database,
}));

const createCaller = createCallerFactory(appRouter);

const OWNER = {
  id: crypto.randomUUID(),
  email: "owner@example.com",
  name: "Owner",
};

function createContext(overrides: Partial<Context> = {}): Context {
  return {
    db: {} as Database,
    user: null,
    ownerEmail: OWNER.email,
    storage: null,
    github: null,
    resHeaders: new Headers(),
    ...overrides,
  };
}

const context = createContext();

describe("health.ping", () => {
  it("responds ok", async () => {
    const result = await createCaller(context).health.ping();

    expect(result.status).toBe("ok");
    expect(typeof result.timestamp).toBe("string");
  });
});

describe("ownerProcedure (me.get)", () => {
  it("rejects a call without a session with UNAUTHORIZED", async () => {
    await expect(createCaller(context).me.get()).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      message: "auth.unauthorized",
    });
  });

  it("rejects a signed-in user who isn't the owner with FORBIDDEN", async () => {
    const caller = createCaller(
      createContext({ user: { ...OWNER, email: "someone@example.com" } }),
    );

    await expect(caller.me.get()).rejects.toMatchObject({
      code: "FORBIDDEN",
      message: "auth.forbidden",
    });
  });

  it("rejects everyone when no owner is configured", async () => {
    const caller = createCaller(
      createContext({ user: OWNER, ownerEmail: null }),
    );

    await expect(caller.me.get()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("returns the user to the owner, whatever the email's case", async () => {
    const user = { ...OWNER, email: "Owner@Example.com" };

    expect(await createCaller(createContext({ user })).me.get()).toEqual({
      user,
    });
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

  it("answers 429 with Retry-After once a client is over the limit, counting each IP separately", async () => {
    const ping = (ip: string) =>
      app.request("/trpc/health.ping", { headers: { "x-forwarded-for": ip } });

    for (let i = 0; i < RATE_LIMITS.requestsPerIp; i++) {
      expect((await ping("192.0.2.10")).status).toBe(200);
    }
    const blocked = await ping("192.0.2.10");

    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("retry-after")).not.toBeNull();
    expect(await blocked.json()).toEqual({ error: "common.tooManyRequests" });
    expect((await ping("192.0.2.11")).status).toBe(200);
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
