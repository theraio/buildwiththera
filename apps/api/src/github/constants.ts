/** Waits before each retry of `stats/commit_activity`, which answers 202 while GitHub computes it. */
export const COMMIT_ACTIVITY_RETRY_DELAYS_MS = [1000, 2000, 3000];

/** How long a repo's statistics are reused before GitHub is asked again. */
export const STATS_CACHE_TTL_MS = 60 * 60 * 1000;

/** A repo whose commit activity is still computing is asked again sooner. */
export const COMPUTING_CACHE_TTL_MS = 60 * 1000;

/** How long the list of the App's repos is reused (the picker and `link` share it). */
export const INSTALLATION_REPOS_CACHE_TTL_MS = 60 * 1000;

/** Repos whose statistics are fetched at once, so a client with many doesn't burst GitHub's limits. */
export const MAX_CONCURRENT_REPOS = 3;

/** Items per GitHub list request (its maximum). */
export const PAGE_SIZE = 100;

/**
 * Pages read from a GitHub list, so a huge repo can't turn one call into hundreds of requests.
 * Shortcut: stops at 1000 items, enough for one agency's clients; raise it (or switch to GraphQL
 * counts) if a repo is busier than that.
 */
export const MAX_PAGES = 10;

/** Longest a single GitHub request may take. */
export const REQUEST_TIMEOUT_MS = 15_000;

export const MS_PER_SECOND = 1000;
export const MS_PER_HOUR = 60 * 60 * 1000;
export const MS_PER_DAY = 24 * MS_PER_HOUR;

export const DAYS_PER_WEEK = 7;

/** A GitHub App private key in PEM form: a BEGIN and END line around the body. */
export const PEM_PRIVATE_KEY =
  /^-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]+-----END [A-Z ]*PRIVATE KEY-----$/;
