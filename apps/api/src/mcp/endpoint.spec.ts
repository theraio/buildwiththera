import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { API_PATHS, joinPath, PROXY_PATHS } from "@thera/contracts/routes";
import { eq } from "drizzle-orm";
import type { Hono } from "hono";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { OAUTH_ALLOWED_REDIRECT_URIS } from "../auth/constants.ts";
import { createAuth } from "../auth/utils/better-auth.ts";
import type { Database } from "../db/client.ts";
import { oauthClient, session, user } from "../db/schemas/auth.ts";
import { lead } from "../db/schemas/lead.ts";
import { createTestDatabase } from "../db/test-database.ts";
import { MAX_BODY_BYTES } from "../trpc/constants.ts";

const holder = vi.hoisted(() => ({ db: null as unknown }));
vi.mock("../db/client.ts", () => ({
  createDatabase: async () => holder.db as Database,
}));

const { createApp } = await import("../server.ts");

const ORIGIN = "https://thera.example.com";
const ISSUER = joinPath(ORIGIN, API_PATHS.auth);
const RESOURCE = joinPath(ORIGIN, PROXY_PATHS.mcp);
const OWNER_EMAIL = "owner@example.com";
const SECRET = "test-secret-test-secret-test-secret";
const CALLBACK = OAUTH_ALLOWED_REDIRECT_URIS[0];

let db: Database;
let close: () => Promise<void>;
let app: Hono;
let ipCounter = 0;

/** A fresh client IP per call, so the per-IP limits don't leak between tests. */
const freshIp = () => `198.51.100.${++ipCounter}`;

beforeAll(async () => {
  ({ db, close } = await createTestDatabase());
  holder.db = db;
});
afterAll(() => close());

beforeEach(async () => {
  vi.stubEnv("BETTER_AUTH_SECRET", SECRET);
  vi.stubEnv("BETTER_AUTH_URL", ORIGIN);
  vi.stubEnv("OWNER_EMAIL", OWNER_EMAIL);
  await db.delete(lead);
  await db.delete(oauthClient);
  await db.delete(session);
  await db.delete(user);
  app = await createApp();
});

afterEach(() => vi.unstubAllEnvs());

function send(
  path: string,
  init: {
    method?: string;
    body?: string;
    headers?: Record<string, string>;
  } = {},
) {
  return app.request(path, {
    method: init.method ?? "GET",
    headers: { "x-forwarded-for": freshIp(), ...init.headers },
    body: init.body,
  });
}

/** A signed-in owner session: the cookie and the user's id. */
async function signIn(email: string) {
  const [row] = await db
    .insert(user)
    .values({ email, name: email, emailVerified: true })
    .returning({ id: user.id });
  const token = randomUUID();
  await db.insert(session).values({
    userId: row.id,
    token,
    expiresAt: new Date(Date.now() + 60_000),
  });
  const signature = createHmac("sha256", SECRET).update(token).digest("base64");
  return {
    id: row.id,
    cookie: `thera.session_token=${encodeURIComponent(`${token}.${signature}`)}`,
  };
}

/** An access token minted by the real flow: register, authorize, consent, exchange the code. */
async function mintToken(cookie: string): Promise<string> {
  const json = { origin: ORIGIN, "content-type": "application/json" };
  const registered = await send(joinPath(API_PATHS.auth, "/oauth2/register"), {
    method: "POST",
    headers: json,
    body: JSON.stringify({
      client_name: "Claude",
      redirect_uris: [CALLBACK],
      token_endpoint_auth_method: "none",
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
    }),
  });
  const { client_id: clientId } = (await registered.json()) as {
    client_id: string;
  };
  const verifier = randomBytes(32).toString("base64url");
  const query = new URLSearchParams({
    client_id: clientId,
    redirect_uri: CALLBACK,
    response_type: "code",
    scope: "openid",
    resource: RESOURCE,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    state: "s",
  });

  const authorized = await send(
    `${joinPath(API_PATHS.auth, "/oauth2/authorize")}?${query}`,
    { headers: { origin: ORIGIN, cookie } },
  );
  // The consent page gets the signed query the provider built.
  const consentQuery = new URL(
    authorized.headers.get("location")!,
    ORIGIN,
  ).search.slice(1);
  const consented = await send(joinPath(API_PATHS.auth, "/oauth2/consent"), {
    method: "POST",
    headers: { ...json, cookie },
    body: JSON.stringify({ accept: true, oauth_query: consentQuery }),
  });
  const { url } = (await consented.json()) as { url: string };
  const code = new URL(url).searchParams.get("code")!;

  const exchanged = await send(joinPath(API_PATHS.auth, "/oauth2/token"), {
    method: "POST",
    headers: {
      origin: ORIGIN,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      code_verifier: verifier,
      redirect_uri: CALLBACK,
      client_id: clientId,
      resource: RESOURCE,
    }).toString(),
  });
  const { access_token } = (await exchanged.json()) as {
    access_token: string;
  };
  return access_token;
}

const rpc = (method: string, token?: string, headers = {}) =>
  send(API_PATHS.mcp, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: {} }),
  });

describe("POST /mcp", () => {
  it("answers 401 with a pointer to the resource metadata when there's no token", async () => {
    const res = await rpc("tools/list");

    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toContain(
      `resource_metadata="${ORIGIN}/.well-known/oauth-protected-resource${PROXY_PATHS.mcp}"`,
    );
  });

  it("answers 401 for a token that isn't one", async () => {
    const res = await rpc("tools/list", "not-a-token");

    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toContain("resource_metadata");
  });

  it("answers 401 for a token signed for another audience", async () => {
    const owner = await signIn(OWNER_EMAIL);
    // Same keys, same issuer: only the audience differs.
    const { token } = await createAuth(
      db,
      {
        secret: SECRET,
        baseUrl: ORIGIN,
        secureCookies: false,
        ownerEmail: OWNER_EMAIL,
        google: null,
      },
      { send: async () => undefined },
    ).api.signJWT({
      body: {
        payload: {
          iss: ISSUER,
          aud: "https://thera.example.com/api/other",
          azp: "some-client",
          sub: owner.id,
          exp: Math.floor(Date.now() / 1000) + 300,
        },
      },
    });

    expect((await rpc("tools/list", token)).status).toBe(401);
  });

  it("lists the three tools for the owner's token", async () => {
    const owner = await signIn(OWNER_EMAIL);
    const token = await mintToken(owner.cookie);

    const res = await rpc("tools/list", token);

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      result: { tools: { name: string }[] };
    };
    expect(body.result.tools.map((tool) => tool.name).sort()).toEqual([
      "list_leads",
      "list_services",
      "upsert_lead",
    ]);
  });

  it("answers 403 for a valid token whose user isn't the owner", async () => {
    const owner = await signIn(OWNER_EMAIL);
    const token = await mintToken(owner.cookie);
    // The signature and claims stay valid; the user the token names no longer is the owner.
    await db
      .update(user)
      .set({ email: "someone@example.com" })
      .where(eq(user.id, owner.id));

    const res = await rpc("tools/list", token);

    expect(res.status).toBe(403);
  });

  it("answers 403 for a browser origin that isn't the web's or claude.ai's", async () => {
    const owner = await signIn(OWNER_EMAIL);
    const token = await mintToken(owner.cookie);

    expect(
      (await rpc("tools/list", token, { origin: "https://evil.example.com" }))
        .status,
    ).toBe(403);
    expect((await rpc("tools/list", token, { origin: ORIGIN })).status).toBe(
      200,
    );
  });

  it("rejects bodies over the small limit with 413, before the token is read", async () => {
    const size = MAX_BODY_BYTES + 1;
    const res = await send(API_PATHS.mcp, {
      method: "POST",
      headers: { "content-length": String(size) },
      body: "x".repeat(size),
    });

    expect(res.status).toBe(413);
  });

  it("answers 429 past the per-IP limit", async () => {
    const ip = "203.0.113.9";
    const call = () =>
      app.request(API_PATHS.mcp, {
        method: "POST",
        headers: { "x-forwarded-for": ip },
      });

    const statuses = [];
    for (let i = 0; i < 61; i++) statuses.push((await call()).status);

    expect(statuses.slice(0, 60)).not.toContain(429);
    expect(statuses[60]).toBe(429);
  });

  it("answers 405 to GET and DELETE", async () => {
    for (const method of ["GET", "DELETE"]) {
      const res = await send(API_PATHS.mcp, { method });

      expect(res.status).toBe(405);
      expect(res.headers.get("allow")).toBe("POST");
    }
  });
});

describe("OAuth discovery at the API's root", () => {
  it("serves the protected resource metadata, whatever host the proxy calls with", async () => {
    const res = await send(
      joinPath("/.well-known/oauth-protected-resource", PROXY_PATHS.mcp),
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      resource: RESOURCE,
      authorization_servers: [ISSUER],
    });
  });

  it("serves the authorization server metadata at the issuer's path", async () => {
    const res = await send(
      joinPath("/.well-known/oauth-authorization-server", API_PATHS.auth),
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      issuer: ISSUER,
      registration_endpoint: joinPath(ISSUER, "/oauth2/register"),
    });
  });

  it("doesn't take over other /.well-known paths", async () => {
    expect((await send("/.well-known/security.txt")).status).toBe(404);
  });
});
