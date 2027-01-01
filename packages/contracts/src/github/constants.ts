// Error keys the GitHub procedures return as the error's `message`, or as a repo's `error` in
// `github.stats`. The web translates them.
export const GITHUB_ERRORS = {
  idInvalid: "github.idInvalid",
  ownerInvalid: "github.ownerInvalid",
  nameInvalid: "github.nameInvalid",
  repoMissing: "github.repoMissing",
  notConfigured: "github.notConfigured",
  alreadyLinked: "github.alreadyLinked",
  repoNotFound: "github.repoNotFound",
  notFound: "github.notFound",
  requestFailed: "github.requestFailed",
  repoUnavailable: "github.repoUnavailable",
  rateLimited: "github.rateLimited",
} as const;

/** How many weeks of commits `github.stats` returns, the current one included. */
export const COMMIT_WEEKS = 12;

/** The window of the pull request counts and the median time to merge. */
export const PULL_REQUEST_WINDOW_DAYS = 90;

/** What a repo's `status` in `github.stats` can be. */
export const GITHUB_REPO_STATUSES = ["ready", "computing", "error"] as const;

/** The groups of figures GitHub answers separately; one failing leaves only its own unavailable. */
export const GITHUB_METRIC_GROUPS = [
  "commits",
  "pullRequests",
  "issues",
  "activity",
] as const;

/** Longest GitHub user or organization login. */
export const MAX_GITHUB_OWNER_LENGTH = 39;

/** Longest GitHub repository name. */
export const MAX_GITHUB_REPO_NAME_LENGTH = 100;

/** What a GitHub user or organization login looks like: letters, digits and inner hyphens. */
export const GITHUB_OWNER_PATTERN =
  /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/;

/** What a GitHub repository name may hold. */
export const GITHUB_REPO_NAME_PATTERN = /^[A-Za-z0-9._-]+$/;
