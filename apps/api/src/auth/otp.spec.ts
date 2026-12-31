import { API_PATHS, joinPath } from "@thera/contracts/routes";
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
  type MockInstance,
} from "vitest";
import type { Database } from "../db/client.ts";
import { session, user, verification } from "../db/schemas/auth.ts";
import { client } from "../db/schemas/client.ts";
import { clientAccess } from "../db/schemas/client-access.ts";
import { otpSend } from "../db/schemas/otp-send.ts";
import { page } from "../db/schemas/page.ts";
import { createTestDatabase } from "../db/test-database.ts";
import { OTP_SEND_PATH, OTP_SIGN_IN_PATH } from "./constants.ts";

// The real floor, for the "response time" specs.
const { OTP_MIN_RESPONSE_MS: FLOOR } =
  await vi.importActual<typeof import("./constants.ts")>("./constants.ts");

const holder = vi.hoisted(() => ({
  db: null as unknown,
  // The response floor the routes use. Off (0) except in the "response time" specs: with it on,
  // every OTP request waits 300 ms, which made this file run for ~45 s of mostly idle waiting.
  floorMs: 0,
}));
vi.mock("./constants.ts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./constants.ts")>()),
  // A getter: `server.ts` reads the constant on every request.
  get OTP_MIN_RESPONSE_MS() {
    return holder.floorMs;
  },
}));
vi.mock("../db/client.ts", () => ({
  createDatabase: async () => holder.db as Database,
}));

const { createApp } = await import("../server.ts");

const OWNER_EMAIL = "owner@example.com";
const SECRET = "test-secret-test-secret-test-secret";
const ORIGIN = "http://localhost:3000";

let db: Database;
let close: () => Promise<void>;
let app: Hono;
let info: MockInstance<typeof console.info>;
let ipCounter = 0;

/** A fresh client IP per call, so the per-IP limits don't leak between tests. */
const freshIp = () => `198.51.100.${++ipCounter}`;

function post(
  path: string,
  body: unknown,
  ip = freshIp(),
  cookie?: string,
  headers: Record<string, string> = {},
) {
  return app.request(joinPath(API_PATHS.auth, path), {
    method: "POST",
    headers: {
      origin: ORIGIN,
      "content-type": "application/json",
      "x-forwarded-for": ip,
      ...(cookie ? { cookie } : {}),
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

const sendCode = (email: string, ip?: string) =>
  post(OTP_SEND_PATH, { email, type: "sign-in" }, ip);

/** The codes the dev email service printed (SMTP_URL is unset), in order, with their recipients. */
function printedEmails() {
  return info.mock.calls
    .map(([line]) => String(line))
    .filter((line) => line.startsWith("Email to "))
    .map((line) => ({
      to: /^Email to (\S+):/.exec(line)?.[1],
      code: /\b(\d{6})\b/.exec(line)?.[1],
    }));
}

async function settle() {
  // The email is fired without being awaited.
  await new Promise((resolve) => setTimeout(resolve, 20));
}

/** Everything a caller could compare: status, the raw body (key order included) and headers. */
async function snapshot(res: Response) {
  const headers = Object.fromEntries(res.headers);
  delete headers.date;
  return { status: res.status, body: await res.text(), headers };
}

beforeAll(async () => {
  ({ db, close } = await createTestDatabase());
  holder.db = db;
});
afterAll(() => close());

beforeEach(async () => {
  vi.stubEnv("BETTER_AUTH_SECRET", SECRET);
  vi.stubEnv("BETTER_AUTH_URL", ORIGIN);
  vi.stubEnv("GOOGLE_CLIENT_ID", "id");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "secret");
  vi.stubEnv("OWNER_EMAIL", OWNER_EMAIL);
  vi.stubEnv("SMTP_URL", "");
  vi.stubEnv("EMAIL_LOG_TO_CONSOLE", "1");
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  info = vi.spyOn(console, "info").mockImplementation(() => undefined);
  await db.delete(client);
  await db.delete(user);
  await db.delete(verification);
  await db.delete(otpSend);
  const [acme] = await db
    .insert(client)
    .values({ name: "Acme", slug: "acme", contactEmail: "a@acme.com" })
    .returning({ id: client.id });
  await db
    .insert(clientAccess)
    .values({ clientId: acme.id, email: "ana@acme.com" });
  app = await createApp();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("sending a code", () => {
  it("sends a 6-digit code to a listed email, in any case", async () => {
    const res = await sendCode("Ana@Acme.com");
    await settle();

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true });
    expect(printedEmails()).toEqual([
      { to: "ana@acme.com", code: expect.stringMatching(/^\d{6}$/) },
    ]);
  });

  it("doesn't store the code as it was sent", async () => {
    await sendCode("ana@acme.com");
    await settle();

    const [row] = await db.select().from(verification);
    expect(row.value).not.toContain(printedEmails()[0].code);
  });

  it("answers identically for listed, unlisted and the owner's email, and only sends to the listed one", async () => {
    const listed = await snapshot(await sendCode("ana@acme.com"));
    const unlisted = await snapshot(await sendCode("stranger@example.com"));
    const owner = await snapshot(await sendCode(OWNER_EMAIL));
    const ownerCased = await snapshot(await sendCode("OWNER@example.com"));
    await settle();

    expect(unlisted).toEqual(listed);
    expect(owner).toEqual(listed);
    expect(ownerCased).toEqual(listed);
    expect(printedEmails().map((email) => email.to)).toEqual(["ana@acme.com"]);
    // Nothing is even stored for them.
    const identifiers = (await db.select().from(verification)).map(
      (row) => row.identifier,
    );
    expect(identifiers).toEqual(["sign-in-otp-ana@acme.com"]);
  });

  it("answers a malformed email the same whether or not it could be listed", async () => {
    const a = await snapshot(await sendCode("not-an-email"));
    const b = await snapshot(await sendCode("ana@acme"));

    expect(a.status).toBe(400);
    expect(b.status).toBe(400);
    expect(printedEmails()).toEqual([]);
  });

  it("refuses every code type but sign-in", async () => {
    for (const type of [
      "email-verification",
      "forget-password",
      "change-email",
    ]) {
      const res = await post(OTP_SEND_PATH, { email: "ana@acme.com", type });
      expect(res.status).toBe(400);
    }
    await settle();
    expect(printedEmails()).toEqual([]);
  });

  it("silently stops sending to one email after 5 codes an hour, from any IP", async () => {
    const results = [];
    for (let i = 0; i < 7; i++)
      results.push(await snapshot(await sendCode("ana@acme.com")));
    await settle();

    expect(new Set(results.map((r) => JSON.stringify(r))).size).toBe(1);
    expect(results[0].status).toBe(200);
    expect(printedEmails()).toHaveLength(5);
  });

  it("limits the send route per IP (3 a minute), listed or not", async () => {
    const ip = freshIp();
    const statuses = [];
    for (let i = 0; i < 5; i++) {
      statuses.push((await sendCode("stranger@example.com", ip)).status);
    }

    expect(statuses).toEqual([200, 200, 200, 429, 429]);
  });

  it("limits the sign-in route per IP, listed or not", async () => {
    const ip = freshIp();
    const statuses = [];
    for (let i = 0; i < 7; i++) {
      statuses.push(
        (
          await post(
            OTP_SIGN_IN_PATH,
            { email: "x@example.com", otp: "000000" },
            ip,
          )
        ).status,
      );
    }

    expect(statuses.slice(0, 5)).toEqual([400, 400, 400, 400, 400]);
    expect(statuses.slice(5)).toEqual([429, 429]);
  });

  it("refuses the other email-OTP routes", async () => {
    for (const path of [
      "/email-otp/verify-email",
      "/email-otp/check-verification-otp",
      "/email-otp/request-password-reset",
      "/email-otp/reset-password",
      "/email-otp/request-email-change",
      "/email-otp/change-email",
      "/forget-password/email-otp",
    ]) {
      const res = await post(path, {
        email: "ana@acme.com",
        otp: "123456",
        type: "sign-in",
      });
      expect(res.status, path).toBe(404);
    }
  });
});

describe("signing in with a code", () => {
  async function signIn(email: string, otp: string, ip = freshIp()) {
    return post(OTP_SIGN_IN_PATH, { email, otp }, ip);
  }

  async function codeFor(email: string) {
    await sendCode(email);
    await settle();
    return printedEmails().at(-1)!.code!;
  }

  it("creates a verified, non-owner user and a session cookie, then serves the portal", async () => {
    const [acme] = await db.select().from(client);
    await db.insert(page).values([
      {
        clientId: acme.id,
        kind: "onboarding",
        title: "Welcome",
        position: 0,
        shared: true,
      },
      {
        clientId: acme.id,
        kind: "branding",
        title: "Brand",
        position: 1,
        shared: true,
      },
      { clientId: acme.id, kind: "contract", title: "Hidden", position: 2 },
    ]);
    const code = await codeFor("ana@acme.com");

    const res = await signIn("ana@acme.com", code);

    expect(res.status).toBe(200);
    const cookie = res.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
    expect(cookie).toContain("thera.session_token=");
    expect(
      await db
        .select({ email: user.email, verified: user.emailVerified })
        .from(user),
    ).toEqual([{ email: "ana@acme.com", verified: true }]);

    const input = encodeURIComponent(JSON.stringify({ slug: "acme" }));
    const pages = await app.request(`/trpc/portal.pages?input=${input}`, {
      headers: { cookie, "x-forwarded-for": freshIp() },
    });
    const body = (await pages.json()) as {
      result: { data: { title: string }[] };
    };
    expect(body.result.data.map((row) => row.title)).toEqual(["Welcome"]);

    // The same session is nothing to an owner procedure.
    const owner = await app.request("/trpc/client.list", {
      headers: { cookie, "x-forwarded-for": freshIp() },
    });
    expect(owner.status).toBe(403);
  });

  it("rejects a wrong code, and locks the code after 3 attempts", async () => {
    const code = await codeFor("ana@acme.com");
    const wrong = code === "000000" ? "111111" : "000000";

    for (let i = 0; i < 3; i++) {
      expect((await signIn("ana@acme.com", wrong)).status).toBe(400);
    }
    const afterLock = await signIn("ana@acme.com", code);

    expect(afterLock.status).toBeGreaterThanOrEqual(400);
    expect(afterLock.headers.getSetCookie()).toEqual([]);
    expect(await db.select().from(user)).toEqual([]);
  });

  it("rejects an expired code", async () => {
    const code = await codeFor("ana@acme.com");
    await db
      .update(verification)
      .set({ expiresAt: new Date(Date.now() - 1000) });

    const res = await signIn("ana@acme.com", code);

    expect(res.status).toBe(400);
    expect(await db.select().from(user)).toEqual([]);
  });

  it("rejects an unlisted email with the same response as a wrong code for a listed one", async () => {
    await codeFor("ana@acme.com");

    const listedWrong = await snapshot(await signIn("ana@acme.com", "000000"));
    const unlisted = await snapshot(
      await signIn("stranger@example.com", "000000"),
    );

    expect(unlisted).toEqual(listedWrong);
    expect(unlisted.status).toBe(400);
    expect(await db.select().from(user)).toEqual([]);
  });

  it("rejects an unlisted email even with a code that is valid in the verification table", async () => {
    // A code issued some other way (a past listing, a bug): the sign-in still checks the list.
    const { createAuth } = await import("./utils/better-auth.ts");
    const auth = createAuth(
      db,
      {
        secret: SECRET,
        baseUrl: ORIGIN,
        secureCookies: false,
        ownerEmail: OWNER_EMAIL,
        google: null,
      },
      { send: async () => undefined },
    );
    const otp = await auth.api.createVerificationOTP({
      body: { email: "stranger@example.com", type: "sign-in" },
    });

    const res = await signIn("stranger@example.com", otp);

    expect(res.status).toBe(400);
    expect(await db.select().from(user)).toEqual([]);
    expect(await db.select().from(session)).toEqual([]);
  });

  it("never opens an owner session by code, even for an existing owner user and a valid code", async () => {
    const { createAuth } = await import("./utils/better-auth.ts");
    await db
      .insert(user)
      .values({ email: OWNER_EMAIL, name: "Owner", emailVerified: true });
    const auth = createAuth(
      db,
      {
        secret: SECRET,
        baseUrl: ORIGIN,
        secureCookies: false,
        ownerEmail: OWNER_EMAIL,
        google: null,
      },
      { send: async () => undefined },
    );
    const otp = await auth.api.createVerificationOTP({
      body: { email: OWNER_EMAIL, type: "sign-in" },
    });

    const res = await signIn(OWNER_EMAIL, otp);

    expect(res.status).toBe(400);
    expect(res.headers.getSetCookie()).toEqual([]);
    expect(await db.select().from(session)).toEqual([]);
  });

  it("stops a signed-in client the moment their email is removed from the list", async () => {
    const code = await codeFor("ana@acme.com");
    const res = await signIn("ana@acme.com", code);
    const cookie = res.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
    const input = encodeURIComponent(JSON.stringify({ slug: "acme" }));
    const call = () =>
      app.request(`/trpc/portal.pages?input=${input}`, {
        headers: { cookie, "x-forwarded-for": freshIp() },
      });
    expect((await call()).status).toBe(200);

    await db.delete(clientAccess);

    expect((await call()).status).toBe(404);
  });
});

describe("user creation", () => {
  async function createUser(email: string, source: "google" | "otp-less") {
    const { createAuth } = await import("./utils/better-auth.ts");
    const auth = createAuth(
      db,
      {
        secret: SECRET,
        baseUrl: ORIGIN,
        secureCookies: false,
        ownerEmail: OWNER_EMAIL,
        google: null,
      },
      { send: async () => undefined },
    );
    const { internalAdapter } = await auth.$context;
    return internalAdapter.createUser(
      { email, name: "Someone", emailVerified: true },
      { method: "oauth", oauth: { providerId: source } },
    );
  }

  it("lets the owner in through Google", async () => {
    await createUser(OWNER_EMAIL, "google");

    expect(await db.select().from(user)).toHaveLength(1);
  });

  it("refuses a client's email through Google: clients only come in by code", async () => {
    await expect(createUser("ana@acme.com", "google")).rejects.toThrow(
      "Not allowed to sign in",
    );
    expect(await db.select().from(user)).toEqual([]);
  });

  it("refuses a session created outside a sign-in request, even for the owner", async () => {
    const { createAuth } = await import("./utils/better-auth.ts");
    const [owner] = await db
      .insert(user)
      .values({ email: OWNER_EMAIL, name: "Owner", emailVerified: true })
      .returning({ id: user.id });
    const auth = createAuth(
      db,
      {
        secret: SECRET,
        baseUrl: ORIGIN,
        secureCookies: false,
        ownerEmail: OWNER_EMAIL,
        google: null,
      },
      { send: async () => undefined },
    );
    const { internalAdapter } = await auth.$context;

    await expect(internalAdapter.createSession(owner.id)).rejects.toThrow();
    expect(await db.select().from(session)).toEqual([]);
  });

  it("refuses an unlisted email through Google", async () => {
    await expect(
      createUser("stranger@example.com", "google"),
    ).rejects.toThrow();
    expect(await db.select().from(user)).toEqual([]);
  });
});

describe("answers that must not tell listed from unlisted", () => {
  const signIn = (email: string, otp: string) =>
    post(OTP_SIGN_IN_PATH, { email, otp });

  async function codeFor(email: string) {
    await sendCode(email);
    await settle();
    return printedEmails().at(-1)!.code!;
  }

  it("answers 4 wrong codes the same for a listed email, an unlisted one and the owner", async () => {
    const code = await codeFor("ana@acme.com");
    const wrong = code === "000000" ? "111111" : "000000";

    for (let attempt = 1; attempt <= 4; attempt++) {
      const listed = await snapshot(await signIn("ana@acme.com", wrong));
      const unlisted = await snapshot(
        await signIn("stranger@example.com", wrong),
      );
      const owner = await snapshot(await signIn(OWNER_EMAIL, wrong));

      expect(unlisted, `attempt ${attempt}`).toEqual(listed);
      expect(owner, `attempt ${attempt}`).toEqual(listed);
      expect(listed.status).toBe(400);
      expect(JSON.parse(listed.body)).toEqual({
        message: "Invalid OTP",
        code: "INVALID_OTP",
      });
    }
  });

  it("answers the right code after 3 wrong ones (locked) like any wrong code", async () => {
    const code = await codeFor("ana@acme.com");
    const wrong = code === "000000" ? "111111" : "000000";
    for (let i = 0; i < 3; i++) await signIn("ana@acme.com", wrong);

    const locked = await snapshot(await signIn("ana@acme.com", code));
    const unlisted = await snapshot(await signIn("stranger@example.com", code));

    expect(locked).toEqual(unlisted);
    expect(locked.status).toBe(400);
    expect(await db.select().from(user)).toEqual([]);
  });

  it("answers an expired code like any wrong code", async () => {
    const code = await codeFor("ana@acme.com");
    await db
      .update(verification)
      .set({ expiresAt: new Date(Date.now() - 1000) });

    const expired = await snapshot(await signIn("ana@acme.com", code));
    const unlisted = await snapshot(await signIn("stranger@example.com", code));

    expect(expired).toEqual(unlisted);
    expect(expired.status).toBe(400);
  });
});

describe("response time", () => {
  beforeEach(() => {
    holder.floorMs = FLOOR;
  });
  afterEach(() => {
    holder.floorMs = 0;
  });

  // Past the floor, a request only gets slower, so a lower bound can't flake on a loaded machine.
  // That the floor holds the same for every branch is shown by the wrapper's own spec (fake
  // timers); this is the smoke check that the routes are wrapped, and every branch is.
  const FLOOR_MS = FLOOR - 15;

  async function elapsed(request: () => Response | Promise<Response>) {
    const started = Date.now();
    await request();
    return Date.now() - started;
  }

  it("holds every send and sign-in branch to at least the minimum", async () => {
    await sendCode("ana@acme.com"); // a live code, so the next wrong sign-in reaches the plugin
    await settle();
    // Past the hour's budget: the sixth send to this email.
    for (let i = 0; i < 4; i++) await sendCode("ana@acme.com");
    const [acme] = await db.select({ id: client.id }).from(client);
    await db
      .insert(clientAccess)
      .values({ clientId: acme.id, email: "bob@acme.com" });

    const branches: Record<string, () => Response | Promise<Response>> = {
      "send, listed": () => sendCode("bob@acme.com"),
      "send, unlisted": () => sendCode("stranger@example.com"),
      "send, owner": () => sendCode(OWNER_EMAIL),
      "send, over budget": () => sendCode("ana@acme.com"),
      "send, bad origin": () =>
        post(
          OTP_SEND_PATH,
          { email: "ana@acme.com", type: "sign-in" },
          freshIp(),
          undefined,
          { origin: "https://evil.test", "sec-fetch-site": "cross-site" },
        ),
      "sign-in, listed, wrong code": () =>
        post(OTP_SIGN_IN_PATH, { email: "ana@acme.com", otp: "000000" }),
      "sign-in, unlisted": () =>
        post(OTP_SIGN_IN_PATH, {
          email: "stranger@example.com",
          otp: "000000",
        }),
      "sign-in, owner": () =>
        post(OTP_SIGN_IN_PATH, { email: OWNER_EMAIL, otp: "000000" }),
      "sign-in, malformed": () =>
        post(OTP_SIGN_IN_PATH, { email: "ana@acme.com", otp: 5 }),
    };

    for (const [name, request] of Object.entries(branches)) {
      expect(await elapsed(request), name).toBeGreaterThanOrEqual(FLOOR_MS);
    }
  });
});

describe("requests refused for reasons of their own", () => {
  const MALFORMED_BODIES: Record<string, Record<string, unknown>> = {
    "no code": { email: "ana@acme.com" },
    "numeric code": { email: "ana@acme.com", otp: 123456 },
    "numeric name": { email: "ana@acme.com", otp: "123456", name: 5 },
    "object image": { email: "ana@acme.com", otp: "123456", image: {} },
    "no email": { otp: "123456" },
  };

  async function asEmail(body: Record<string, unknown>, email: string) {
    return snapshot(
      await post(OTP_SIGN_IN_PATH, {
        ...body,
        ...("email" in body ? { email } : {}),
      }),
    );
  }

  it.each(Object.keys(MALFORMED_BODIES))(
    "answers a malformed sign-in body (%s) the same for a listed and an unlisted email",
    async (name) => {
      await sendCode("ana@acme.com");
      await settle();

      const listed = await asEmail(MALFORMED_BODIES[name], "ana@acme.com");
      const unlisted = await asEmail(
        MALFORMED_BODIES[name],
        "stranger@example.com",
      );
      const owner = await asEmail(MALFORMED_BODIES[name], OWNER_EMAIL);

      expect(unlisted).toEqual(listed);
      expect(owner).toEqual(listed);
      expect(listed.status).toBe(400);
      expect(JSON.parse(listed.body)).toEqual({
        message: "Invalid OTP",
        code: "INVALID_OTP",
      });
    },
  );

  it("doesn't use up an attempt of the live code", async () => {
    await sendCode("ana@acme.com");
    await settle();
    const code = printedEmails().at(-1)!.code!;
    for (const body of Object.values(MALFORMED_BODIES)) {
      await post(OTP_SIGN_IN_PATH, body);
    }

    const res = await post(OTP_SIGN_IN_PATH, {
      email: "ana@acme.com",
      otp: code,
    });

    expect(res.status).toBe(200);
  });

  const BAD_REQUESTS: Record<string, Record<string, string>> = {
    "a foreign Origin": {
      origin: "https://evil.test",
      "sec-fetch-site": "cross-site",
      "sec-fetch-mode": "cors",
    },
    "Origin: null": { origin: "null", "sec-fetch-site": "cross-site" },
    "a cross-site navigation": {
      "sec-fetch-site": "cross-site",
      "sec-fetch-mode": "navigate",
      "sec-fetch-dest": "document",
    },
  };

  it.each(Object.keys(BAD_REQUESTS))(
    "refuses %s the same for a listed and an unlisted email on both routes, spending nothing",
    async (name) => {
      const headers = BAD_REQUESTS[name];
      const send = (email: string) =>
        post(
          OTP_SEND_PATH,
          { email, type: "sign-in" },
          freshIp(),
          undefined,
          headers,
        );
      const signIn = (email: string) =>
        post(
          OTP_SIGN_IN_PATH,
          { email, otp: "123456" },
          freshIp(),
          undefined,
          headers,
        );

      const sends = [
        await snapshot(await send("ana@acme.com")),
        await snapshot(await send("stranger@example.com")),
        await snapshot(await send(OWNER_EMAIL)),
      ];
      const signIns = [
        await snapshot(await signIn("ana@acme.com")),
        await snapshot(await signIn("stranger@example.com")),
        await snapshot(await signIn(OWNER_EMAIL)),
      ];
      await settle();

      expect(sends[0].status).toBe(403);
      expect(sends[1]).toEqual(sends[0]);
      expect(sends[2]).toEqual(sends[0]);
      expect(signIns[0].status).toBe(403);
      expect(signIns[1]).toEqual(signIns[0]);
      expect(signIns[2]).toEqual(signIns[0]);
      // Nothing was spent, stored or sent.
      expect(await db.select().from(otpSend)).toEqual([]);
      expect(await db.select().from(verification)).toEqual([]);
      expect(printedEmails()).toEqual([]);
    },
  );

  it("refuses a foreign Origin on a request with cookies the same for everyone too", async () => {
    const send = (email: string) =>
      post(
        OTP_SEND_PATH,
        { email, type: "sign-in" },
        freshIp(),
        "thera.session_token=x",
        { origin: "https://evil.test" },
      );

    const listed = await snapshot(await send("ana@acme.com"));
    const unlisted = await snapshot(await send("stranger@example.com"));

    expect(listed.status).toBe(403);
    expect(unlisted).toEqual(listed);
    expect(await db.select().from(otpSend)).toEqual([]);
  });

  it("still sends for a request from the app's own origin", async () => {
    const res = await post(
      OTP_SEND_PATH,
      { email: "ana@acme.com", type: "sign-in" },
      freshIp(),
      undefined,
      { "sec-fetch-site": "same-origin", "sec-fetch-mode": "cors" },
    );
    await settle();

    expect(res.status).toBe(200);
    expect(printedEmails()).toHaveLength(1);
  });
});

describe("resending a code", () => {
  it("sends the same live code again, so a third party asking can't invalidate it", async () => {
    await sendCode("ana@acme.com");
    await sendCode("ana@acme.com");
    await settle();

    const [first, second] = printedEmails();
    expect(second.code).toBe(first.code);

    const res = await post(OTP_SIGN_IN_PATH, {
      email: "ana@acme.com",
      otp: first.code,
    });
    expect(res.status).toBe(200);
  });
});
