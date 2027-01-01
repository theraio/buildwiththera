import type { GithubMetrics } from "@thera/contracts/github";

/** The GitHub App's credentials. */
export type GitHubConfig = {
  appId: string;
  /** PEM, with real line breaks. */
  privateKey: string;
};

export type GitHubResponse = { status: number; data: unknown };

/** The one thing the API does with GitHub. Specs swap it for a fake. */
export type GitHub = {
  /**
   * Calls the GitHub REST API as the App itself (`installationId` `null`, for `/app/*`) or as one of
   * its installations. `route` is Octokit's `"GET /repos/{owner}/{repo}"` form. Throws on a 4xx/5xx.
   */
  request: (
    installationId: number | null,
    route: string,
    params?: Record<string, unknown>,
  ) => Promise<GitHubResponse>;
};

/** A repository that can be linked, plus what its stats need. */
export type RepoRef = {
  owner: string;
  name: string;
  installationId: number;
};

/** Pull requests with the moments the figures are computed from. */
export type PullRequestTimes = { created_at: string; merged_at: string | null };

/** Pull requests opened and merged in a window, and the hours each merged one took. */
export type PullRequestStats = {
  opened: number;
  merged: number;
  mergeHours: number[];
};

/** What an Octokit `RequestError` carries that the error keys depend on. */
export type GitHubRequestError = {
  status?: unknown;
  response?: { headers?: Record<string, unknown> };
};

/** One repo's metrics and what the client-wide median needs. */
export type RepoData = {
  metrics: GithubMetrics;
  /** Hours to merge of each PR merged in the window. */
  mergeHours: number[];
  /** Error key of the first request that failed when only some did; `null` when none did. */
  warning: string | null;
};
