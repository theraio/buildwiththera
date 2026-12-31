import { App } from "@octokit/app";
import { Octokit } from "@octokit/core";
import { REQUEST_TIMEOUT_MS } from "./constants.ts";
import type { GitHub, GitHubConfig } from "./types.ts";

// Every request, the ones that mint installation tokens included, gives up after the timeout: all of
// them go through the class' `fetch`, and installation clients are built from the same class.
const TimeoutOctokit = Octokit.defaults({
  request: {
    fetch: (url: string | URL | Request, init?: RequestInit) =>
      fetch(url, {
        ...init,
        signal: init?.signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      }),
  },
});

/**
 * Builds the GitHub client from the App's credentials.
 *
 * @param config - The App id and private key.
 * @returns The client. Installation tokens are minted and cached by Octokit, never logged or returned.
 */
export function createGitHub(config: GitHubConfig): GitHub {
  const app = new App({
    appId: config.appId,
    privateKey: config.privateKey,
    Octokit: TimeoutOctokit,
  });

  return {
    async request(installationId, route, params) {
      const octokit =
        installationId === null
          ? app.octokit
          : await app.getInstallationOctokit(installationId);
      const { status, data } = await octokit.request(route, params);
      return { status, data };
    },
  };
}
