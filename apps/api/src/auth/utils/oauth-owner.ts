import type { BetterAuthPlugin } from "better-auth";
import {
  APIError,
  createAuthMiddleware,
  getSessionFromCtx,
} from "better-auth/api";
import {
  JWT_TOKEN_PATH,
  OAUTH_ALLOWED_REDIRECT_URIS,
  OAUTH_ALLOWED_TOKEN_AUTH_METHODS,
  OAUTH_FORBIDDEN_REGISTER_FIELDS,
  OAUTH_GRANT_PATHS,
  OAUTH_REGISTER_PATH,
} from "../constants.ts";
import { isOwnerEmail } from "./owner.ts";

/**
 * Whether a user may manage OAuth clients and resources, and grant tokens: only the owner.
 *
 * @param user - The signed-in user, when there is one.
 * @param ownerEmail - `OWNER_EMAIL`, lowercased, or `null`.
 * @returns `true` for the owner.
 */
export function isOwnerUser(
  user: { email: string } | undefined,
  ownerEmail: string | null,
): boolean {
  return user !== undefined && isOwnerEmail(user.email, ownerEmail);
}

/**
 * Guards the OAuth routes the provider plugin leaves open: a portal client signed in through a
 * code holds a Better Auth session too, and must not be able to authorize or consent (an
 * authorize request with no session is fine: it redirects to the login page). Registration
 * accepts only the connector's redirect URI. The `jwt` plugin's session-to-JWT endpoint is off.
 *
 * @param ownerEmail - `OWNER_EMAIL`, lowercased, or `null` (then nobody is the owner).
 * @returns A Better Auth plugin holding only `hooks.before` rules.
 */
export function ownerOnlyOAuth(ownerEmail: string | null): BetterAuthPlugin {
  return {
    id: "owner-only-oauth",
    hooks: {
      before: [
        {
          matcher: (ctx) => OAUTH_GRANT_PATHS.has(ctx.path ?? ""),
          handler: createAuthMiddleware(async (ctx) => {
            const session = await getSessionFromCtx(ctx);
            if (session && !isOwnerUser(session.user, ownerEmail)) {
              throw new APIError("FORBIDDEN", {
                error: "access_denied",
                error_description: "Only the owner can authorize a connector",
              });
            }
          }),
        },
        {
          matcher: (ctx) => ctx.path === OAUTH_REGISTER_PATH,
          handler: createAuthMiddleware(async (ctx) => {
            const body = (ctx.body ?? {}) as Record<string, unknown>;
            const uris = body.redirect_uris;
            // Anonymous registrations get nothing but the callback: no extra redirects or keys.
            const extras = OAUTH_FORBIDDEN_REGISTER_FIELDS.some(
              (field) => body[field] !== undefined,
            );
            const method = body.token_endpoint_auth_method;
            const allowedMethod =
              method === undefined ||
              (typeof method === "string" &&
                OAUTH_ALLOWED_TOKEN_AUTH_METHODS.includes(method));
            const allowed =
              !extras &&
              allowedMethod &&
              Array.isArray(uris) &&
              uris.length > 0 &&
              uris.every(
                (uri) =>
                  typeof uri === "string" &&
                  OAUTH_ALLOWED_REDIRECT_URIS.includes(uri),
              );
            if (!allowed) {
              throw new APIError("BAD_REQUEST", {
                error: "invalid_redirect_uri",
                error_description: "redirect_uri is not allowed",
              });
            }
          }),
        },
        {
          matcher: (ctx) => ctx.path === JWT_TOKEN_PATH,
          handler: createAuthMiddleware(async () => {
            throw new APIError("NOT_FOUND");
          }),
        },
      ],
    },
  };
}
