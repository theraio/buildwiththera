import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { secureHeaders } from "hono/secure-headers";
import { AUTH_BASE_PATH } from "./auth/constants.ts";
import { createAuth } from "./auth/utils/better-auth.ts";
import { getAuthConfig } from "./auth/utils/config.ts";
import { createDatabase } from "./db/client.ts";
import { RATE_LIMITS } from "./rate-limit/constants.ts";
import { createRateLimitMiddleware } from "./rate-limit/middleware.ts";
import { createRateLimiter } from "./rate-limit/rate-limit.ts";
import { MAX_BODY_BYTES, TRPC_ENDPOINT } from "./trpc/constants.ts";
import { createContextFactory } from "./trpc/context.ts";
import { appRouter } from "./trpc/root-router.ts";
import { getLoggableError } from "./trpc/utils.ts";

export async function createApp(): Promise<Hono> {
  const app = new Hono();
  // Read first, so a misconfigured production server fails before it connects to anything.
  const authConfig = getAuthConfig();
  const db = await createDatabase();
  const auth = createAuth(db, authConfig);
  const createContext = createContextFactory(auth, authConfig.ownerEmail);

  // nosniff, frame denial, no referrer leaks, etc. on every response.
  app.use(secureHeaders());

  // Expose the Drizzle instance to every route as `ctx.get("db")`.
  app.use(async (ctx, next) => {
    ctx.set("db", db);
    await next();
  });

  // Plain REST, so container probes don't need to speak tRPC.
  app.get("/health", (ctx) => ctx.json({ status: "ok" }));
  // Reject oversized bodies before they're read, so they can't tie up memory.
  for (const path of [`${TRPC_ENDPOINT}/*`, `${AUTH_BASE_PATH}/*`]) {
    app.use(
      path,
      bodyLimit({
        maxSize: MAX_BODY_BYTES,
        onError: (ctx) => ctx.json({ error: "Payload too large" }, 413),
      }),
    );
  }
  // Better Auth's routes (Google sign-in and its callback, session, sign-out).
  app.on(["GET", "POST"], `${AUTH_BASE_PATH}/*`, (ctx) =>
    auth.handler(ctx.req.raw),
  );
  // Per-IP limit on every tRPC request, ahead of the handler: `createContext` looks the session up
  // (a database query), which a flood must not reach.
  app.use(
    `${TRPC_ENDPOINT}/*`,
    createRateLimitMiddleware(
      createRateLimiter(),
      "requests",
      RATE_LIMITS.requestsPerIp,
    ),
  );
  app.all(`${TRPC_ENDPOINT}/*`, (ctx) =>
    fetchRequestHandler({
      endpoint: TRPC_ENDPOINT,
      req: ctx.req.raw,
      router: appRouter,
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

  app.notFound((ctx) => ctx.json({ error: "Not found" }, 404));

  return app;
}
