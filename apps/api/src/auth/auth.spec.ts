import { API_PATHS } from "@thera/contracts/routes";
import type { Hono } from "hono";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Database } from "../db/client.ts";
import { createApp } from "../server.ts";
import { AUTH_COOKIE_PREFIX } from "./constants.ts";

// Better Auth's tables, in memory.
const store = vi.hoisted(
  () => ({}) as Record<string, Record<string, unknown>[]>,
);

// Skip the real connection (and its startup ping) in specs.
vi.mock("../db/client.ts", () => ({
  createDatabase: async () => ({}) as Database,
}));

// Better Auth runs for real, on its in-memory adapter instead of Postgres.
vi.mock("better-auth/adapters/drizzle", async () => {
  const { memoryAdapter } = await import("better-auth/adapters/memory");
  return { drizzleAdapter: () => memoryAdapter(store) };
});

const { createAuth } = await import("./utils/better-auth.ts");

const OWNER_EMAIL = "owner@example.com";
const EMAIL = { send: async () => undefined };
const GOOGLE_SOURCE = {
  method: "oauth",
  oauth: { providerId: "google" },
} as const;

const CONFIG = {
  secret: "test-secret-test-secret-test-secret",
  baseUrl: "http://localhost:3000",
  secureCookies: false,
  ownerEmail: OWNER_EMAIL,
  google: { clientId: "id", clientSecret: "secret" },
};

/** Creates a user the way a first Google sign-in does, which runs the `create.before` hook. */
async function createUser(email: string, emailVerified = true) {
  const auth = createAuth({} as Database, CONFIG, EMAIL);
  const { internalAdapter } = await auth.$context;
  return internalAdapter.createUser(
    { email, name: "Someone", emailVerified },
    GOOGLE_SOURCE,
  );
}

beforeEach(() => {
  for (const model of ["user", "session", "account", "verification"]) {
    store[model] = [];
  }
});

describe("owner-only sign-in", () => {
  it("creates the owner's user", async () => {
    await createUser(OWNER_EMAIL);

    expect(store.user).toEqual([
      expect.objectContaining({ email: OWNER_EMAIL }),
    ]);
  });

  it("accepts the owner's email in any case", async () => {
    await createUser("Owner@EXAMPLE.com");

    expect(store.user).toHaveLength(1);
  });

  it("rejects any other email without creating a user row", async () => {
    await expect(createUser("intruder@example.com")).rejects.toThrow(
      "Not allowed to sign in",
    );

    expect(store.user).toEqual([]);
  });

  it("rejects the owner's email when Google hasn't verified it, without creating a user row", async () => {
    await expect(createUser(OWNER_EMAIL, false)).rejects.toThrow(
      "Not allowed to sign in",
    );

    expect(store.user).toEqual([]);
  });

  it("rejects everyone when no owner is configured", async () => {
    const auth = createAuth(
      {} as Database,
      { ...CONFIG, ownerEmail: null },
      EMAIL,
    );
    const { internalAdapter } = await auth.$context;

    await expect(
      internalAdapter.createUser(
        { email: OWNER_EMAIL, name: "Owner", emailVerified: true },
        GOOGLE_SOURCE,
      ),
    ).rejects.toThrow("Not allowed to sign in");
    expect(store.user).toEqual([]);
  });
});

describe("auth routes", () => {
  let app: Hono;

  beforeEach(async () => {
    // Google configured means a real secret is required, whatever NODE_ENV is.
    vi.stubEnv("BETTER_AUTH_SECRET", CONFIG.secret);
    vi.stubEnv("BETTER_AUTH_URL", CONFIG.baseUrl);
    vi.stubEnv("GOOGLE_CLIENT_ID", "id");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "secret");
    app = await createApp();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("answers Better Auth's health check", async () => {
    const res = await app.request(`${API_PATHS.auth}/ok`);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it("has no email and password sign-in", async () => {
    const res = await app.request(`${API_PATHS.auth}/sign-in/email`, {
      method: "POST",
      headers: {
        origin: CONFIG.baseUrl,
        "content-type": "application/json",
      },
      body: JSON.stringify({ email: OWNER_EMAIL, password: "correct-horse" }),
    });

    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.headers.getSetCookie()).toEqual([]);
    expect(store.user).toEqual([]);
  });

  it("reports no session without a cookie", async () => {
    const res = await app.request(`${API_PATHS.auth}/get-session`);

    expect(await res.json()).toBeNull();
  });

  it("starts the Google sign-in with HttpOnly, SameSite=Lax cookies, not Secure outside production", async () => {
    const res = await app.request(`${API_PATHS.auth}/sign-in/social`, {
      method: "POST",
      headers: {
        origin: CONFIG.baseUrl,
        "content-type": "application/json",
      },
      body: JSON.stringify({ provider: "google", callbackURL: "/dashboard" }),
    });

    expect(res.status).toBe(200);
    expect(((await res.json()) as { url: string }).url).toMatch(
      /^https:\/\/accounts\.google\.com\//,
    );
    const cookies = res.headers.getSetCookie();
    expect(cookies.length).toBeGreaterThan(0);
    for (const cookie of cookies) {
      expect(cookie).toContain(`${AUTH_COOKIE_PREFIX}.`);
      expect(cookie).toMatch(/HttpOnly/);
      expect(cookie).toMatch(/SameSite=Lax/);
      expect(cookie).not.toMatch(/Secure/);
    }
  });

  it("rate limits the auth routes per client IP", async () => {
    const call = () =>
      app.request(`${API_PATHS.auth}/ok`, {
        headers: { "x-forwarded-for": "198.51.100.7" },
      });

    const statuses: number[] = [];
    for (let i = 0; i < 70; i++) statuses.push((await call()).status);

    expect(statuses).toContain(429);
    expect(statuses[0]).toBe(200);
  });
});
