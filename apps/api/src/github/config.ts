import { PEM_PRIVATE_KEY } from "./constants.ts";
import type { GitHubConfig } from "./types.ts";

/**
 * Reads the GitHub App's settings from `GITHUB_APP_ID` and `GITHUB_APP_PRIVATE_KEY` (a PEM; a
 * single line with `\n` escapes works too).
 *
 * @returns The settings, or `null` when either is unset outside production: the GitHub procedures
 *   then answer 503 `github.notConfigured` so `pnpm dev` needs no GitHub App.
 * @throws In production, if either is missing; and in any environment, if the key is not a PEM
 *   private key. Either way a misconfigured server fails at startup.
 */
export function getGitHubConfig(): GitHubConfig | null {
  const { GITHUB_APP_ID, GITHUB_APP_PRIVATE_KEY } = process.env;

  const missing = [
    !GITHUB_APP_ID && "GITHUB_APP_ID",
    !GITHUB_APP_PRIVATE_KEY && "GITHUB_APP_PRIVATE_KEY",
  ].filter(Boolean);

  if (missing.length > 0) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(`${missing.join(", ")} not set — see .env.example`);
    }
    return null;
  }

  const privateKey = GITHUB_APP_PRIVATE_KEY!.replace(/\\n/g, "\n");
  if (!PEM_PRIVATE_KEY.test(privateKey.trim())) {
    throw new Error(
      "GITHUB_APP_PRIVATE_KEY is not a PEM private key (expected -----BEGIN ... PRIVATE KEY----- and -----END ... PRIVATE KEY-----); paste the whole .pem file, with its line breaks as \\n if it is on one line",
    );
  }

  return { appId: GITHUB_APP_ID!, privateKey };
}
