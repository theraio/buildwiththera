import { beforeAll, describe, expect, it, vi } from "vitest";
import { COMMON_ERRORS } from "@thera/contracts/common";
import { MAX_UPLOAD_BODY_BYTES } from "@thera/contracts/files";
import {
  API_PATHS,
  joinPath,
  MAX_BATCH_SIZE,
  MAX_TRPC_BODY_BYTES,
} from "@thera/contracts/routes";
import type { Hono } from "hono";
import type { Database } from "./db/client.ts";
import { createApp } from "./server.ts";
import { MAX_BODY_BYTES } from "./trpc/constants.ts";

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
    const size = MAX_TRPC_BODY_BYTES + 1;
    const res = await app.request(joinPath(API_PATHS.trpc, "health.ping"), {
      method: "POST",
      headers: { "content-length": String(size) },
      body: "x".repeat(size),
    });

    expect(res.status).toBe(413);
  });

  it("only lets requests with a session cookie send bodies over the small limit", async () => {
    const post = (size: number, cookie?: string) =>
      app.request(joinPath(API_PATHS.trpc, "health.ping"), {
        method: "POST",
        headers: {
          "content-length": String(size),
          ...(cookie ? { cookie } : {}),
        },
        body: "x".repeat(size),
      });
    const big = MAX_BODY_BYTES + 1;

    expect((await post(big)).status).toBe(413);
    expect((await post(big, "theme=dark")).status).toBe(413);
    // A cookie that only ends in the right name isn't the session cookie.
    expect((await post(big, "x-thera.session_token=a")).status).toBe(413);
    expect((await post(big, "a=b; thera.session_token=abc")).status).not.toBe(
      413,
    );
    expect(
      (await post(big, "__Secure-thera.session_token=abc")).status,
    ).not.toBe(413);
    expect(
      (await post(MAX_TRPC_BODY_BYTES + 1, "thera.session_token=abc")).status,
    ).toBe(413);
  });

  it("rejects a batch over the size cap with 400, and accepts one at the cap", async () => {
    const batch = (size: number) =>
      app.request(
        `${joinPath(API_PATHS.trpc, Array(size).fill("health.ping").join(","))}?batch=1&input=%7B%7D`,
        { headers: { "x-forwarded-for": "198.51.100.5" } },
      );

    expect((await batch(MAX_BATCH_SIZE)).status).toBe(200);
    expect((await batch(MAX_BATCH_SIZE + 1)).status).toBe(400);
  });

  it("rejects oversized auth bodies with 413", async () => {
    const res = await app.request(joinPath(API_PATHS.auth, "sign-in/email"), {
      method: "POST",
      headers: { "content-length": String(1024 * 1024) },
      body: "x".repeat(1024 * 1024),
    });

    expect(res.status).toBe(413);
  });

  it("only lets requests with a session cookie send upload-sized bodies, and caps those too", async () => {
    const post = (size: number, cookie?: string) =>
      app.request(API_PATHS.upload, {
        method: "POST",
        headers: {
          "content-length": String(size),
          "content-type": "multipart/form-data; boundary=x",
          ...(cookie ? { cookie } : {}),
        },
        body: "x".repeat(size),
      });

    expect((await post(MAX_BODY_BYTES + 1)).status).toBe(413);
    // Past the small limit, with a cookie, the handler decides (no valid session here: 401 or 500).
    expect(
      (await post(MAX_BODY_BYTES + 1, "thera.session_token=a")).status,
    ).not.toBe(413);
    expect(
      (await post(MAX_UPLOAD_BODY_BYTES + 1, "thera.session_token=a")).status,
    ).toBe(413);
  });
});
