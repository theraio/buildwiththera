import { COMMON_ERRORS } from "@thera/contracts/common";
import { MAX_UPLOAD_BODY_BYTES } from "@thera/contracts/files";
import {
  API_PATHS,
  joinPath,
  MAX_BATCH_SIZE,
  MAX_TRPC_BODY_BYTES,
  OAUTH_WELL_KNOWN_PATHS,
} from "@thera/contracts/routes";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { Hono, type Context } from "hono";
import { bodyLimit } from "hono/body-limit";
import { secureHeaders } from "hono/secure-headers";
import {
  OAUTH_ALLOWED_REDIRECT_URIS,
  OTP_MIN_RESPONSE_MS,
  OTP_SEND_PATH,
  OTP_SIGN_IN_PATH,
} from "./auth/constants.ts";
import { hasSessionCookie } from "./auth/utils/session-cookie.ts";
import { createAuth } from "./auth/utils/better-auth.ts";
import { getAuthConfig } from "./auth/utils/config.ts";
import { withClientFetchMode } from "./auth/utils/fetch-mode.ts";
import { getMcpResource } from "./auth/utils/mcp-resource.ts";
import { withMinimumDuration } from "./auth/utils/min-duration.ts";
import { getSessionUser } from "./auth/utils/session-user.ts";
import { createDatabase } from "./db/client.ts";
import { getEmailService } from "./email/email.ts";
import { getStorageConfig } from "./files/config.ts";
import { createStorage } from "./files/storage.ts";
import { createUploadHandler } from "./files/upload.ts";
import { getGitHubConfig } from "./github/config.ts";
import { createGitHub } from "./github/github-app.ts";
import { createMcpHandler } from "./mcp/mcp.ts";
import { RATE_LIMITS } from "./rate-limit/constants.ts";
import { createRateLimitMiddleware } from "./rate-limit/middleware.ts";
import { createRateLimiter } from "./rate-limit/rate-limit.ts";
import { MAX_BODY_BYTES } from "./trpc/constants.ts";
import { createContextFactory } from "./trpc/context.ts";
import { appRouter } from "./trpc/root-router.ts";
import { getLoggableError } from "./trpc/utils.ts";

const TRPC_ROUTES = joinPath(API_PATHS.trpc, "*");
const AUTH_ROUTES = joinPath(API_PATHS.auth, "*");
// The provider's discovery documents at the root: the resource or issuer path follows the name.
const WELL_KNOWN_ROUTES = Object.values(OAUTH_WELL_KNOWN_PATHS).map((path) =>
  joinPath(path, "*"),
);
const OTP_ROUTES = new Set([
  joinPath(API_PATHS.auth, OTP_SEND_PATH),
  joinPath(API_PATHS.auth, OTP_SIGN_IN_PATH),
]);

// Route and duration only: no email, IP or code.
function warnSlowOtpRoute(path: string, elapsedMs: number) {
  console.warn(
    `OTP route ${path} took ${elapsedMs} ms, over the ${OTP_MIN_RESPONSE_MS} ms response floor`,
  );
}

export async function createApp(): Promise<Hono> {
  const app = new Hono();
  // Read first, so a misconfigured production server fails before it connects to anything.
  const authConfig = getAuthConfig();
  // Throws in production without SMTP_URL/EMAIL_FROM; prints emails to stdout in dev without them.
  const email = getEmailService();
  const db = await createDatabase();
  const auth = createAuth(db, authConfig, email);
  // `null` when S3 isn't configured outside production: uploads answer 503 then.
  const storageConfig = getStorageConfig();
  const storage = storageConfig ? createStorage(storageConfig) : null;
  // `null` when the GitHub App isn't configured outside production: GitHub features answer 503.
  const githubConfig = getGitHubConfig();
  const github = githubConfig ? createGitHub(githubConfig) : null;
  const createContext = createContextFactory(
    auth,
    authConfig.ownerEmail,
    storage,
    github,
  );
  const rateLimiter = createRateLimiter();

  // nosniff, frame denial, no referrer leaks, etc. on every response.
  app.use(secureHeaders());

  // Expose the Drizzle instance to every route as `ctx.get("db")`.
  app.use(async (ctx, next) => {
    ctx.set("db", db);
    await next();
  });

  // Plain REST, so container probes don't need to speak tRPC.
  app.get(API_PATHS.health, (ctx) => ctx.json({ status: "ok" }));
  // Reject oversized bodies before they're read, so they can't tie up memory.
  const limitBody = (maxSize: number) =>
    bodyLimit({
      maxSize,
      onError: (ctx) => ctx.json({ error: COMMON_ERRORS.payloadTooLarge }, 413),
    });
  const smallBodyLimit = limitBody(MAX_BODY_BYTES);
  const largeBodyLimit = limitBody(MAX_TRPC_BODY_BYTES);
  const uploadBodyLimit = limitBody(MAX_UPLOAD_BODY_BYTES);
  app.use(AUTH_ROUTES, smallBodyLimit);
  // Page content needs the big limit, but this runs before auth, so only requests that carry a
  // session cookie get it. The cookie isn't verified here: it just keeps bodies of that size away
  // from callers who never signed in.
  app.use(TRPC_ROUTES, (ctx, next) =>
    (hasSessionCookie(ctx.req.raw.headers) ? largeBodyLimit : smallBodyLimit)(
      ctx,
      next,
    ),
  );
  // Uploads follow the same rule as page content: the big limit is for requests that carry a
  // session cookie, which the handler then verifies.
  app.post(
    API_PATHS.upload,
    (ctx, next) =>
      (hasSessionCookie(ctx.req.raw.headers)
        ? uploadBodyLimit
        : smallBodyLimit)(ctx, next),
    createRateLimitMiddleware(rateLimiter, "uploads", RATE_LIMITS.uploadsPerIp),
    createUploadHandler({
      getUser: (headers) => getSessionUser(auth, headers),
      ownerEmail: authConfig.ownerEmail,
      storage,
    }),
  );
  // Better Auth's routes (Google sign-in and its callback, session, sign-out).
  const handleAuth = (ctx: Context) => {
    const path = new URL(ctx.req.url).pathname;
    const request = withClientFetchMode(ctx.req.raw);
    // Around the whole handler: Better Auth's own `after` hook never runs when a `before` hook
    // answers or throws.
    return OTP_ROUTES.has(path)
      ? withMinimumDuration(
          OTP_MIN_RESPONSE_MS,
          () => auth.handler(request),
          warnSlowOtpRoute.bind(null, path),
        )
      : auth.handler(request);
  };
  app.on(["GET", "POST"], AUTH_ROUTES, handleAuth);
  // The provider's discovery documents at the root (the web proxies them from its own root).
  app.on(["GET", "HEAD"], WELL_KNOWN_ROUTES, handleAuth);
  // The MCP connector's endpoint, stateless: small body, then the per-IP limit, then the OAuth
  // guard (bearer token + owner check). The resource is the web's public URL, not this route.
  const handleMcp = createMcpHandler(
    db,
    auth,
    authConfig.ownerEmail,
    getMcpResource(authConfig),
    [
      ...(authConfig.baseUrl ? [new URL(authConfig.baseUrl).origin] : []),
      ...OAUTH_ALLOWED_REDIRECT_URIS.map((uri) => new URL(uri).origin),
    ],
  );
  app.post(
    API_PATHS.mcp,
    smallBodyLimit,
    createRateLimitMiddleware(rateLimiter, "mcp", RATE_LIMITS.requestsPerIp),
    (ctx) => handleMcp(ctx.req.raw),
  );
  // No server-initiated stream (no GET, no session to DELETE).
  app.all(API_PATHS.mcp, (ctx) => ctx.body(null, 405, { Allow: "POST" }));
  // Per-IP limit on every tRPC request, ahead of the handler: `createContext` looks the session up
  // (a database query), which a flood must not reach.
  app.use(
    TRPC_ROUTES,
    createRateLimitMiddleware(
      rateLimiter,
      "requests",
      RATE_LIMITS.requestsPerIp,
    ),
  );
  app.all(TRPC_ROUTES, (ctx) =>
    fetchRequestHandler({
      endpoint: API_PATHS.trpc,
      req: ctx.req.raw,
      router: appRouter,
      maxBatchSize: MAX_BATCH_SIZE,
      createContext: (opts) => createContext(opts, ctx),
      // Clients only get a generic key for unexpected errors (see trpc.ts), so log the real one.
      onError: ({ error, path }) => {
        if (error.code === "INTERNAL_SERVER_ERROR") {
          console.error(
            `tRPC ${path ?? "<unknown>"} failed:`,
            getLoggableError(error),
          );
        }
      },
    }),
  );

  app.notFound((ctx) => ctx.json({ error: COMMON_ERRORS.notFound }, 404));

  return app;
}
