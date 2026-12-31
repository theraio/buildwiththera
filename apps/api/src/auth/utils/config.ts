import { MIN_SECRET_LENGTH } from "../constants.ts";
import type { AuthConfig } from "../types.ts";

/**
 * Reads the auth settings from `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `OWNER_EMAIL`,
 * `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
 *
 * @returns The settings.
 * @throws In production, if any of them is missing, the secret is shorter than
 *   `MIN_SECRET_LENGTH`, or the URL isn't https, so a misconfigured server fails at startup. Outside
 *   production, the same secret rules apply as soon as a Google credential is set; without one,
 *   missing values stay `undefined` (and nobody can sign in).
 */
export function getAuthConfig(): AuthConfig {
  const {
    BETTER_AUTH_SECRET,
    BETTER_AUTH_URL,
    OWNER_EMAIL,
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
  } = process.env;
  const isProduction = process.env.NODE_ENV === "production";

  // With Google configured, sessions for real accounts exist, so the secret must be a real one in
  // any environment, not only in production. The `.env.example` placeholder is shorter than the
  // minimum on purpose, so this refuses it too.
  const requiresRealSecret =
    isProduction || Boolean(GOOGLE_CLIENT_ID || GOOGLE_CLIENT_SECRET);
  const problems = [
    ...(requiresRealSecret
      ? [
          !BETTER_AUTH_SECRET && "BETTER_AUTH_SECRET is not set",
          BETTER_AUTH_SECRET &&
            BETTER_AUTH_SECRET.length < MIN_SECRET_LENGTH &&
            `BETTER_AUTH_SECRET must be at least ${MIN_SECRET_LENGTH} characters`,
          // Without it Better Auth trusts each request's own origin instead of one fixed origin.
          !BETTER_AUTH_URL && "BETTER_AUTH_URL is not set",
        ]
      : []),
    ...(isProduction
      ? [
          BETTER_AUTH_URL &&
            URL.canParse(BETTER_AUTH_URL) &&
            new URL(BETTER_AUTH_URL).protocol !== "https:" &&
            "BETTER_AUTH_URL must use https",
          BETTER_AUTH_URL &&
            !URL.canParse(BETTER_AUTH_URL) &&
            "BETTER_AUTH_URL is not a valid URL",
          !OWNER_EMAIL && "OWNER_EMAIL is not set",
          !GOOGLE_CLIENT_ID && "GOOGLE_CLIENT_ID is not set",
          !GOOGLE_CLIENT_SECRET && "GOOGLE_CLIENT_SECRET is not set",
        ]
      : []),
  ].filter(Boolean);

  if (problems.length > 0) {
    throw new Error(`${problems.join("; ")} — see .env.example`);
  }

  return {
    secret: BETTER_AUTH_SECRET || undefined,
    baseUrl: BETTER_AUTH_URL || undefined,
    secureCookies: isProduction,
    ownerEmail: OWNER_EMAIL?.trim().toLowerCase() || null,
    google:
      GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET
        ? { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET }
        : null,
  };
}
