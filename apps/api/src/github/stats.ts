import {
  PULL_REQUEST_WINDOW_DAYS,
  type GithubMetricGroup,
} from "@thera/contracts/github";
import {
  COMMIT_ACTIVITY_RETRY_DELAYS_MS,
  COMPUTING_CACHE_TTL_MS,
  MS_PER_DAY,
  PAGE_SIZE,
  STATS_CACHE_TTL_MS,
} from "./constants.ts";
import { paginate } from "./paginate.ts";
import {
  pullRequestsSchema,
  repoSchema,
  searchCountSchema,
} from "./schemas.ts";
import type { GitHub, RepoData, RepoRef } from "./types.ts";
import {
  getCommitWeeks,
  getErrorKey,
  getMedian,
  getPullRequestStats,
  roundHours,
} from "./utils.ts";

// A shared promise per repo, so concurrent calls make one round of requests.
type CacheEntry = { promise: Promise<RepoData>; expiresAt: number };

// shortcut: in-memory cache, move to a table if we scale out
const cache = new Map<string, CacheEntry>();

function getCacheKey(owner: string, name: string): string {
  return `${owner}/${name}`.toLowerCase();
}

/** Empties the cache. Only specs call it. */
export function clearStatsCache(): void {
  cache.clear();
}

/**
 * Forgets a repo's cached statistics, e.g. when it is unlinked.
 *
 * @param owner - The repo's owner.
 * @param name - The repo's name.
 */
export function evictRepoData(owner: string, name: string): void {
  cache.delete(getCacheKey(owner, name));
}

/**
 * The commit activity of the last weeks. GitHub answers 202 while it computes them: this waits and
 * asks again a few times.
 *
 * @returns The weeks, or `null` when GitHub is still computing after the last retry.
 */
async function getWeeks(github: GitHub, repo: RepoRef, now: Date) {
  for (let attempt = 0; ; attempt++) {
    const { status, data } = await github.request(
      repo.installationId,
      "GET /repos/{owner}/{repo}/stats/commit_activity",
      { owner: repo.owner, repo: repo.name },
    );
    if (status !== 202) return getCommitWeeks(data, now);

    const delay = COMMIT_ACTIVITY_RETRY_DELAYS_MS[attempt];
    if (delay === undefined) return null;
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
}

/** Pull requests created or merged since `since`, newest activity first. */
async function getPullRequests(github: GitHub, repo: RepoRef, since: Date) {
  return paginate(
    async (page) =>
      pullRequestsSchema.parse(
        (
          await github.request(
            repo.installationId,
            "GET /repos/{owner}/{repo}/pulls",
            {
              owner: repo.owner,
              repo: repo.name,
              state: "all",
              sort: "updated",
              direction: "desc",
              per_page: PAGE_SIZE,
              page,
            },
          )
        ).data,
      ),
    // Sorted by last update: once one is older than the window, so is everything after it.
    (items) => Date.parse(items[items.length - 1].updated_at) < since.getTime(),
  );
}

/** Issues only: the `is:issue` qualifier leaves pull requests out. */
async function getIssueCount(
  github: GitHub,
  repo: RepoRef,
  state: "open" | "closed",
) {
  const { data } = await github.request(
    repo.installationId,
    "GET /search/issues",
    {
      q: `repo:${repo.owner}/${repo.name} is:issue is:${state}`,
      per_page: 1,
    },
  );
  return searchCountSchema.parse(data).total_count;
}

async function fetchRepoData(
  github: GitHub,
  repo: RepoRef,
  now: Date,
): Promise<RepoData> {
  const since = new Date(now.getTime() - PULL_REQUEST_WINDOW_DAYS * MS_PER_DAY);
  // Each request on its own: one failing leaves only its metrics unavailable.
  const results = await Promise.allSettled([
    github
      .request(repo.installationId, "GET /repos/{owner}/{repo}", {
        owner: repo.owner,
        repo: repo.name,
      })
      .then(({ data }) => repoSchema.parse(data).pushed_at),
    getWeeks(github, repo, now),
    getPullRequests(github, repo, since),
    getIssueCount(github, repo, "open"),
    getIssueCount(github, repo, "closed"),
  ]);
  const [pushedAt, weeks, pulls, issuesOpen, issuesClosed] = results;
  const failures = results.filter((result) => result.status === "rejected");
  // Nothing answered (the repo is gone, the App was uninstalled, rate limited): a repo error.
  if (failures.length === results.length) throw failures[0].reason;

  const pullStats =
    pulls.status === "fulfilled"
      ? getPullRequestStats(pulls.value, since)
      : null;
  const hasIssues =
    issuesOpen.status === "fulfilled" && issuesClosed.status === "fulfilled";
  const unavailable: GithubMetricGroup[] = [];
  if (weeks.status === "rejected") unavailable.push("commits");
  if (!pullStats) unavailable.push("pullRequests");
  if (!hasIssues) unavailable.push("issues");
  if (pushedAt.status === "rejected") unavailable.push("activity");
  const mergeHours = pullStats?.mergeHours ?? [];

  return {
    mergeHours,
    warning: failures.length > 0 ? getErrorKey(failures[0].reason) : null,
    metrics: {
      weeks: weeks.status === "fulfilled" ? weeks.value : null,
      prsOpened: pullStats?.opened ?? null,
      prsMerged: pullStats?.merged ?? null,
      medianHoursToMerge: roundHours(getMedian(mergeHours)),
      issuesOpen: hasIssues ? issuesOpen.value : null,
      issuesClosed: hasIssues ? issuesClosed.value : null,
      lastActivityAt: pushedAt.status === "fulfilled" ? pushedAt.value : null,
      unavailable,
    },
  };
}

/**
 * A repo's statistics, from the cache when they were read less than an hour ago. Calls that come
 * while the first is still fetching share its requests.
 *
 * @param github - The GitHub client.
 * @param repo - The repo and the installation that sees it.
 * @param now - The current moment.
 * @returns The data. `metrics.weeks` is `null` while GitHub still computes the commit activity;
 *   that, and data with a failed part, is cached for a minute only.
 * @throws What the GitHub requests throw when every one failed. Failures are never cached.
 */
export function getRepoData(
  github: GitHub,
  repo: RepoRef,
  now: Date,
): Promise<RepoData> {
  const key = getCacheKey(repo.owner, repo.name);
  const hit = cache.get(key);
  if (hit && hit.expiresAt > now.getTime()) return hit.promise;

  const entry: CacheEntry = {
    promise: fetchRepoData(github, repo, now),
    // Until it settles, so others wait for it.
    expiresAt: Number.POSITIVE_INFINITY,
  };
  cache.set(key, entry);
  entry.promise.then(
    ({ metrics, warning }) => {
      entry.expiresAt =
        now.getTime() +
        (metrics.weeks && !warning
          ? STATS_CACHE_TTL_MS
          : COMPUTING_CACHE_TTL_MS);
    },
    () => {
      if (cache.get(key) === entry) cache.delete(key);
    },
  );
  return entry.promise;
}
