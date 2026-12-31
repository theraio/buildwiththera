import { beforeAll, describe, expect, it, vi } from "vitest";
import { COMMON_ERRORS } from "@thera/contracts/common";
import { API_PATHS, joinPath } from "@thera/contracts/routes";
import type { Hono } from "hono";
import type { Database } from "./db/client.ts";
import { createApp } from "./server.ts";

// Skip the real connection (and its startup ping) in specs.
vi.mock("./db/client.ts", () => ({
  createDatabase: async () => ({}) as Database,
}));

describe("api server", () => {
  let app: Hono;

  beforeAll(async () => {
    app = await createApp();
  });

  it("reports healthy on GET /health", async () => {
    const res = await app.request(API_PATHS.health);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok" });
  });

  it("sets secure headers", async () => {
    const res = await app.request(API_PATHS.health);

    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("returns 404 for unknown routes", async () => {
    const res = await app.request("/nope");

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: COMMON_ERRORS.notFound });
  });

  it("rejects oversized tRPC bodies with 413", async () => {
    const res = await app.request(joinPath(API_PATHS.trpc, "health.ping"), {
      method: "POST",
      headers: { "content-length": String(1024 * 1024) },
      body: "x".repeat(1024 * 1024),
    });

    expect(res.status).toBe(413);
  });

  it("rejects oversized auth bodies with 413", async () => {
    const res = await app.request(joinPath(API_PATHS.auth, "sign-in/email"), {
      method: "POST",
      headers: { "content-length": String(1024 * 1024) },
      body: "x".repeat(1024 * 1024),
    });

    expect(res.status).toBe(413);
  });
});
