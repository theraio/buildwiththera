import { createHmac, randomUUID } from "node:crypto";
import { API_PATHS, joinPath, PROXY_PATHS } from "@thera/contracts/routes";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Database } from "../db/client.ts";
import { oauthClient, session, user } from "../db/schemas/auth.ts";
import { createTestDatabase } from "../db/test-database.ts";
import { OAUTH_ALLOWED_REDIRECT_URIS } from "./constants.ts";
import { createAuth } from "./utils/better-auth.ts";

const ORIGIN = "https://thera.example.com";
const ISSUER = joinPath(ORIGIN, API_PATHS.auth);
const RESOURCE = joinPath(ORIGIN, PROXY_PATHS.mcp);
const OWNER_EMAIL = "owner@example.com";
const SECRET = "test-secret-test-secret-test-secret";
const CALLBACK = OAUTH_ALLOWED_REDIRECT_URIS[0];

const CONFIG = {
  secret: SECRET,
  baseUrl: ORIGIN,
  secureCookies: false,
  ownerEmail: OWNER_EMAIL,
  google: null,
};

let db: Database;
let close: () => Promise<void>;
let auth: ReturnType<typeof createAuth>;
let ipCounter = 0;

beforeAll(async () => {
  ({ db, close } = await createTestDatabase());
});
afterAll(() => close());

beforeEach(async () => {
  await db.delete(oauthClient);
  await db.delete(session);
  await db.delete(user);
  auth = createAuth(db, CONFIG, { send: async () => undefined });
});

/** A signed session cookie for a user with a live session row, whatever way they signed in. */
async function cookieFor(email: string) {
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
  return `thera.session_token=${encodeURIComponent(`${token}.${signature}`)}`;
}

function request(
  url: string,
  init: { method?: string; body?: unknown; cookie?: string } = {},
) {
  return auth.handler(
    new Request(url, {
      method: init.method ?? "GET",
      headers: {
        origin: ORIGIN,
        "content-type": "application/json",
        "x-forwarded-for": `198.51.100.${++ipCounter}`,
        ...(init.cookie ? { cookie: init.cookie } : {}),
      },
      body: init.body ? JSON.stringify(init.body) : undefined,
      redirect: "manual",
    }),
  );
}

const authUrl = (path: string) => joinPath(ISSUER, path);
const register = (redirectUris: unknown) =>
  request(authUrl("/oauth2/register"), {
    method: "POST",
    body: {
      client_name: "Claude",
      redirect_uris: redirectUris,
      token_endpoint_auth_method: "none",
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
    },
  });

describe("discovery", () => {
  it("serves the authorization server metadata with this issuer and dynamic registration", async () => {
    const res = await request(
      joinPath(ISSUER, "/.well-known/oauth-authorization-server"),
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      issuer: ISSUER,
      authorization_endpoint: authUrl("/oauth2/authorize"),
      token_endpoint: authUrl("/oauth2/token"),
      registration_endpoint: authUrl("/oauth2/register"),
      code_challenge_methods_supported: ["S256"],
    });
  });

  it("serves the protected resource metadata for the MCP endpoint on the web origin", async () => {
    const res = await request(
      joinPath(
        ORIGIN,
        "/.well-known/oauth-protected-resource",
        PROXY_PATHS.mcp,
      ),
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      resource: RESOURCE,
      authorization_servers: [ISSUER],
      bearer_methods_supported: ["header"],
    });
  });
});

describe("dynamic client registration", () => {
  it.each(["client_secret_post", "client_secret_basic"])(
    "registers a confidential client (%s) for claude.ai's callback",
    async (method) => {
      const res = await request(authUrl("/oauth2/register"), {
        method: "POST",
        body: {
          client_name: "Claude",
          redirect_uris: [CALLBACK],
          token_endpoint_auth_method: method,
          grant_types: ["authorization_code", "refresh_token"],
          response_types: ["code"],
        },
      });

      expect(res.status).toBe(201);
      expect(await res.json()).toEqual(
        expect.objectContaining({ client_secret: expect.any(String) }),
      );
    },
  );

  it("registers a public client for claude.ai's callback", async () => {
    const res = await register([CALLBACK]);

    expect(res.status).toBe(201);
    const body = (await res.json()) as { client_id: string };
    const rows = await db.select().from(oauthClient);
    expect(rows).toEqual([
      expect.objectContaining({
        clientId: body.client_id,
        redirectUris: [CALLBACK],
        userId: null,
      }),
    ]);
  });

  it.each([
    ["another host", ["https://evil.example.com/callback"]],
    ["the callback plus another", [CALLBACK, "https://evil.example.com/cb"]],
    ["a look-alike path", [`${CALLBACK}/../x`]],
    ["an empty list", []],
    ["none", undefined],
    ["a non-list", CALLBACK],
  ])("refuses %s", async (_name, uris) => {
    const res = await register(uris);

    expect(res.status).toBe(400);
    expect(await db.select().from(oauthClient)).toEqual([]);
  });

  it.each([
    [
      "key-based client auth",
      { token_endpoint_auth_method: "private_key_jwt" },
    ],
    [
      "a logout redirect",
      { post_logout_redirect_uris: ["https://evil.example.com"] },
    ],
    [
      "a backchannel logout",
      { backchannel_logout_uri: "https://evil.example.com" },
    ],
    ["its own keys", { jwks_uri: "https://evil.example.com/jwks" }],
  ])("refuses a registration asking for %s", async (_name, extra) => {
    const res = await request(authUrl("/oauth2/register"), {
      method: "POST",
      body: { client_name: "Claude", redirect_uris: [CALLBACK], ...extra },
    });

    expect(res.status).toBe(400);
    expect(await db.select().from(oauthClient)).toEqual([]);
  });
});

describe("granting access", () => {
  const authorizeUrl = (clientId: string) => {
    const url = new URL(authUrl("/oauth2/authorize"));
    url.search = new URLSearchParams({
      client_id: clientId,
      redirect_uri: CALLBACK,
      response_type: "code",
      scope: "openid",
      resource: RESOURCE,
      code_challenge: "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
      code_challenge_method: "S256",
      state: "s",
    }).toString();
    return url.toString();
  };
  const registeredClientId = async () =>
    ((await (await register([CALLBACK])).json()) as { client_id: string })
      .client_id;

  it("sends a signed-out visitor to the login page", async () => {
    const res = await request(authorizeUrl(await registeredClientId()));

    expect(res.status).toBe(302);
    expect(new URL(res.headers.get("location")!, ORIGIN).pathname).toBe(
      "/login",
    );
  });

  it("lets the owner's session continue to the consent page", async () => {
    const cookie = await cookieFor(OWNER_EMAIL);

    const res = await request(authorizeUrl(await registeredClientId()), {
      cookie,
    });

    expect(res.status).toBe(302);
    expect(new URL(res.headers.get("location")!, ORIGIN).pathname).toBe(
      "/consent",
    );
  });

  it("refuses a portal client's session at authorize, consent and continue", async () => {
    const cookie = await cookieFor("ana@acme.com");

    const authorize = await request(authorizeUrl(await registeredClientId()), {
      cookie,
    });
    const consent = await request(authUrl("/oauth2/consent"), {
      method: "POST",
      body: { accept: true },
      cookie,
    });
    const proceed = await request(authUrl("/oauth2/continue"), {
      method: "POST",
      body: { postLogin: true },
      cookie,
    });

    expect([authorize.status, consent.status, proceed.status]).toEqual([
      403, 403, 403,
    ]);
  });

  it("doesn't let a portal client's session register a client of its own", async () => {
    const cookie = await cookieFor("ana@acme.com");

    const res = await request(authUrl("/oauth2/create-client"), {
      method: "POST",
      body: { redirect_uris: [CALLBACK] },
      cookie,
    });

    expect(res.status).toBe(401);
    expect(await db.select().from(oauthClient)).toEqual([]);
  });

  it("doesn't issue a JWT for a session", async () => {
    const cookie = await cookieFor(OWNER_EMAIL);

    const res = await request(authUrl("/token"), { cookie });

    expect(res.status).toBe(404);
  });
});
