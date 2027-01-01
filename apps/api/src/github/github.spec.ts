import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import type { Database } from "../db/client.ts";
import { client } from "../db/schemas/client.ts";
import { githubRepo } from "../db/schemas/github-repo.ts";
import { createTestDatabase } from "../db/test-database.ts";
import { appRouter } from "../trpc/root-router.ts";
import { createCallerFactory } from "../trpc/trpc.ts";
import type { Context } from "../trpc/types.ts";
import { clearStatsCache } from "./stats.ts";
import type { GitHub } from "./types.ts";

// No waiting between the retries of the commit activity.
vi.mock("./constants.ts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./constants.ts")>()),
  COMMIT_ACTIVITY_RETRY_DELAYS_MS: [0, 0],
}));

const OWNER = { id: "u1", email: "owner@example.com", name: "Owner" };
const createCaller = createCallerFactory(appRouter);
// A Wednesday: its week starts on Sunday 2026-06-14, and the 90-day window on 2026-03-19.
const NOW = "2026-06-17T12:00:00Z";
const seconds = (iso: string) => Date.parse(iso) / 1000;

let db: Database;
let close: () => Promise<void>;
let clientId: string;

type FakeRepo = {
  pushedAt?: string | null;
  /** `stats/commit_activity` answers, one per call; the last one repeats. */
  commitActivity?: { status: number; data: unknown }[];
  pulls?: {
    created_at: string;
    updated_at: string;
    merged_at: string | null;
  }[];
  openIssues?: number;
  closedIssues?: number;
  /** Makes every request about the repo fail with this. */
  failure?: unknown;
  /** Makes only the requests to these routes fail. */
  failRoutes?: Record<string, unknown>;
};

/** A GitHub with two installations, answering by route like the real one. */
function createFakeGitHub(
  repos: Record<string, FakeRepo> = {},
  { delayMs = 0 } = {},
) {
  const commitCalls: Record<string, number> = {};
  let inFlight = 0;
  const stats = { maxInFlight: 0 };
  const request = vi.fn<GitHub["request"]>(
    async (installationId, route, params = {}) => {
      // The search carries the repo in its query, the others in their path parameters.
      const fullName =
        route === "GET /search/issues"
          ? /^repo:(\S+)/.exec(String(params.q))![1]
          : `${params.owner}/${params.repo}`;
      const repo = repos[fullName] ?? {};
      if (repo.failure) throw repo.failure;
      if (repo.failRoutes?.[route]) throw repo.failRoutes[route];

      inFlight++;
      stats.maxInFlight = Math.max(stats.maxInFlight, inFlight);
      if (delayMs) await new Promise((resolve) => setTimeout(resolve, delayMs));
      try {
        return answer();
      } finally {
        inFlight--;
      }

      function answer() {
        switch (route) {
          case "GET /app/installations":
            return {
              status: 200,
              data:
                params.page === 1
                  ? [
                      { id: 1, suspended_at: null },
                      { id: 2, suspended_at: null },
                      { id: 3, suspended_at: "2026-01-01T00:00:00Z" },
                    ]
                  : [],
            };
          case "GET /installation/repositories": {
            // Installation 1 has 101 repos, so its list takes two pages.
            const all =
              installationId === 1
                ? Array.from({ length: 101 }, (_, i) => ({
                    name: i === 0 ? "Web" : `filler-${i}`,
                    owner: { login: "Acme" },
                    private: i === 0,
                    default_branch: "main",
                  }))
                : [
                    {
                      name: "api",
                      owner: { login: "acme-labs" },
                      private: false,
                      default_branch: "develop",
                    },
                  ];
            const page = Number(params.page);
            return {
              status: 200,
              data: { repositories: all.slice((page - 1) * 100, page * 100) },
            };
          }
          case "GET /repos/{owner}/{repo}":
            return {
              status: 200,
              data: { pushed_at: repo.pushedAt ?? "2026-06-16T08:00:00Z" },
            };
          case "GET /repos/{owner}/{repo}/stats/commit_activity": {
            const answers = repo.commitActivity ?? [{ status: 200, data: [] }];
            const call = (commitCalls[fullName] ??= 0);
            commitCalls[fullName]++;
            return answers[Math.min(call, answers.length - 1)];
          }
          case "GET /repos/{owner}/{repo}/pulls":
            return {
              status: 200,
              data: params.page === 1 ? (repo.pulls ?? []) : [],
            };
          case "GET /search/issues": {
            const isOpen = String(params.q).endsWith("is:open");
            return {
              status: 200,
              data: {
                total_count: isOpen
                  ? (repo.openIssues ?? 0)
                  : (repo.closedIssues ?? 0),
              },
            };
          }
          default:
            throw new Error(`unexpected request ${route}`);
        }
      }
    },
  );
  return { request, stats };
}

function callerFor(github: GitHub | null, user: Context["user"] = OWNER) {
  return createCaller({
    db,
    user,
    ownerEmail: OWNER.email,
    storage: null,
    github,
    resHeaders: new Headers(),
  });
}

async function linkRepo(
  owner: string,
  name: string,
  installationId = 1,
  forClient = clientId,
) {
  const [row] = await db
    .insert(githubRepo)
    .values({ clientId: forClient, owner, name, installationId })
    .returning();
  return row;
}

beforeAll(async () => {
  ({ db, close } = await createTestDatabase());
});
afterAll(() => close());
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  clearStatsCache();
  await db.delete(client);
  [{ id: clientId }] = await db
    .insert(client)
    .values({ name: "Acme", slug: "acme", contactEmail: "a@acme.com" })
    .returning({ id: client.id });
});
afterEach(() => vi.useRealTimers());

describe("github.installationRepos", () => {
  it("lists the repos of every active installation, across pages, sorted", async () => {
    const fake = createFakeGitHub();

    const repos = await callerFor(fake).github.installationRepos();

    expect(repos).toHaveLength(102);
    expect(repos).toContainEqual({
      owner: "acme-labs",
      name: "api",
      installationId: 2,
      private: false,
      defaultBranch: "develop",
    });
    expect(repos).toContainEqual({
      owner: "Acme",
      name: "Web",
      installationId: 1,
      private: true,
      defaultBranch: "main",
    });
    // The suspended installation 3 is never asked.
    expect(fake.request).not.toHaveBeenCalledWith(
      3,
      expect.anything(),
      expect.anything(),
    );
  });

  it("answers BAD_GATEWAY with a key, not GitHub's message, when GitHub fails", async () => {
    const github = {
      request: vi.fn().mockRejectedValue(new Error("secret token abc")),
    };

    await expect(
      callerFor(github).github.installationRepos(),
    ).rejects.toMatchObject({
      code: "BAD_GATEWAY",
      message: "github.requestFailed",
    });
  });
});

describe("the list of the App's repos", () => {
  it("is shared by the picker and link for a minute", async () => {
    const fake = createFakeGitHub();
    const caller = callerFor(fake);

    await caller.github.installationRepos();
    const requests = fake.request.mock.calls.length;
    await caller.github.link({ clientId, owner: "Acme", name: "Web" });
    await caller.github.installationRepos();

    expect(fake.request.mock.calls).toHaveLength(requests);

    vi.setSystemTime("2026-06-17T12:01:01Z");
    await caller.github.installationRepos();
    expect(fake.request.mock.calls).toHaveLength(requests * 2);
  });

  it("isn't kept when GitHub fails", async () => {
    const github = {
      request: vi
        .fn<GitHub["request"]>()
        .mockRejectedValueOnce(new Error("down")),
    };
    const caller = callerFor(github);

    await expect(caller.github.installationRepos()).rejects.toMatchObject({
      code: "BAD_GATEWAY",
    });
    github.request.mockResolvedValue({ status: 200, data: [] });
    await expect(caller.github.installationRepos()).resolves.toEqual([]);
  });
});

describe("github.link", () => {
  it("links a repo the App can see, with its installation and GitHub's spelling", async () => {
    const linked = await callerFor(createFakeGitHub()).github.link({
      clientId,
      owner: "acme",
      name: "web",
    });

    expect(linked).toMatchObject({
      clientId,
      owner: "Acme",
      name: "Web",
      installationId: 1,
    });
    expect(await db.select().from(githubRepo)).toHaveLength(1);
  });

  it("answers NOT_FOUND for a repo no installation sees", async () => {
    await expect(
      callerFor(createFakeGitHub()).github.link({
        clientId,
        owner: "someone",
        name: "else",
      }),
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
      message: "github.repoNotFound",
    });
    expect(await db.select().from(githubRepo)).toHaveLength(0);
  });

  it("answers BAD_REQUEST github.alreadyLinked for a repo the client already has", async () => {
    const caller = callerFor(createFakeGitHub());
    const input = { clientId, owner: "Acme", name: "Web" };
    await caller.github.link(input);

    await expect(
      caller.github.link({ ...input, owner: "acme" }),
    ).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "github.alreadyLinked",
    });
  });

  it("lets two clients link the same repo", async () => {
    const [other] = await db
      .insert(client)
      .values({ name: "Beta", slug: "beta", contactEmail: "b@beta.com" })
      .returning({ id: client.id });
    const caller = callerFor(createFakeGitHub());
    await caller.github.link({ clientId, owner: "Acme", name: "Web" });

    await expect(
      caller.github.link({ clientId: other.id, owner: "Acme", name: "Web" }),
    ).resolves.toMatchObject({ clientId: other.id });
  });

  it("answers NOT_FOUND for a client that doesn't exist", async () => {
    await expect(
      callerFor(createFakeGitHub()).github.link({
        clientId: crypto.randomUUID(),
        owner: "Acme",
        name: "Web",
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", message: "clients.notFound" });
  });

  it("rejects an owner or name that isn't a GitHub name", async () => {
    await expect(
      callerFor(createFakeGitHub()).github.link({
        clientId,
        owner: "Acme",
        name: "../x",
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});

describe("github.unlink", () => {
  it("removes the link", async () => {
    const row = await linkRepo("Acme", "Web");

    expect(await callerFor(null).github.unlink({ id: row.id })).toEqual({
      id: row.id,
    });
    expect(await db.select().from(githubRepo)).toHaveLength(0);
  });

  it("answers NOT_FOUND for a link that doesn't exist", async () => {
    await expect(
      callerFor(null).github.unlink({ id: crypto.randomUUID() }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", message: "github.notFound" });
  });
});

describe("github.stats", () => {
  const PULLS = [
    // Opened and merged in the window, 10 hours.
    {
      created_at: "2026-06-10T00:00:00Z",
      updated_at: "2026-06-10T10:00:00Z",
      merged_at: "2026-06-10T10:00:00Z",
    },
    // Opened and merged in the window, 24 hours.
    {
      created_at: "2026-06-01T00:00:00Z",
      updated_at: "2026-06-02T00:00:00Z",
      merged_at: "2026-06-02T00:00:00Z",
    },
    // Opened before the window, merged inside it: counts as merged only.
    {
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-06-05T00:00:00Z",
      merged_at: "2026-06-05T00:00:00Z",
    },
    // Opened in the window, still open: with the first two, 3 opened.
    {
      created_at: "2026-05-01T00:00:00Z",
      updated_at: "2026-05-02T00:00:00Z",
      merged_at: null,
    },
  ];
  const ACTIVITY = {
    status: 200,
    data: [
      { week: seconds("2026-04-05T00:00:00Z"), total: 4 },
      { week: seconds("2026-06-14T00:00:00Z"), total: 7 },
    ],
  };

  it("computes the weekly commits, PR counts, median merge time, issues and last activity", async () => {
    await linkRepo("Acme", "Web");
    const fake = createFakeGitHub({
      "Acme/Web": {
        commitActivity: [ACTIVITY],
        pulls: PULLS,
        openIssues: 5,
        closedIssues: 12,
        pushedAt: "2026-06-16T08:00:00Z",
      },
    });

    const { repos, totals } = await callerFor(fake).github.stats({ clientId });

    expect(repos).toHaveLength(1);
    expect(repos[0]).toMatchObject({
      owner: "Acme",
      name: "Web",
      status: "ready",
      error: null,
    });
    const metrics = repos[0].metrics!;
    expect(metrics.weeks).toHaveLength(12);
    expect(metrics.weeks?.map((week) => week.commits)).toEqual([
      0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 7,
    ]);
    expect(metrics.weeks?.[0].weekStart).toBe("2026-03-29");
    expect(metrics.prsOpened).toBe(3);
    expect(metrics.prsMerged).toBe(3);
    // 10h, 24h and 3720h merge times: the odd count's middle one.
    expect(metrics.medianHoursToMerge).toBe(24);
    expect(metrics.issuesOpen).toBe(5);
    expect(metrics.issuesClosed).toBe(12);
    expect(metrics.lastActivityAt).toBe("2026-06-16T08:00:00Z");
    expect(totals).toEqual(metrics);
  });

  it("averages the two middle merge times when their count is even", async () => {
    await linkRepo("Acme", "Web");
    const fake = createFakeGitHub({
      "Acme/Web": { pulls: PULLS.slice(0, 2) },
    });

    const { repos } = await callerFor(fake).github.stats({ clientId });

    expect(repos[0].metrics?.medianHoursToMerge).toBe(17);
  });

  it("has no median without a merged PR, and asks only for issues, not pull requests", async () => {
    await linkRepo("Acme", "Web");
    const fake = createFakeGitHub({
      "Acme/Web": { pulls: PULLS.slice(3) },
    });

    const { repos } = await callerFor(fake).github.stats({ clientId });

    expect(repos[0].metrics?.medianHoursToMerge).toBeNull();
    const queries = fake.request.mock.calls
      .filter(([, route]) => route === "GET /search/issues")
      .map(([, , params]) => params?.q);
    expect(queries).toEqual([
      "repo:Acme/Web is:issue is:open",
      "repo:Acme/Web is:issue is:closed",
    ]);
  });

  it("sums the repos, takes the median of all merged PRs and the latest activity", async () => {
    await linkRepo("Acme", "Web");
    await linkRepo("Acme", "Api", 1);
    const fake = createFakeGitHub({
      "Acme/Web": {
        commitActivity: [ACTIVITY],
        pulls: [PULLS[0]],
        openIssues: 1,
        closedIssues: 2,
        pushedAt: "2026-06-01T00:00:00Z",
      },
      "Acme/Api": {
        commitActivity: [ACTIVITY],
        pulls: [PULLS[1], PULLS[3]],
        openIssues: 3,
        closedIssues: 4,
        pushedAt: "2026-06-16T00:00:00Z",
      },
    });

    const { repos, totals } = await callerFor(fake).github.stats({ clientId });

    expect(repos.map((repo) => repo.name)).toEqual(["Api", "Web"]);
    expect(totals).toMatchObject({
      prsOpened: 3,
      prsMerged: 2,
      // The 10h and the 24h merge, whichever repo they come from.
      medianHoursToMerge: 17,
      issuesOpen: 4,
      issuesClosed: 6,
      lastActivityAt: "2026-06-16T00:00:00Z",
    });
    expect(totals?.weeks?.map((week) => week.commits)).toEqual([
      0, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 14,
    ]);
  });

  it("retries while GitHub computes the commit activity, then uses it", async () => {
    await linkRepo("Acme", "Web");
    const fake = createFakeGitHub({
      "Acme/Web": {
        commitActivity: [{ status: 202, data: {} }, ACTIVITY],
      },
    });

    const { repos } = await callerFor(fake).github.stats({ clientId });

    expect(repos[0].status).toBe("ready");
    expect(repos[0].metrics?.weeks?.[11].commits).toBe(7);
  });

  it("answers computing, with the rest of the stats, when it is still 202 after the retries", async () => {
    await linkRepo("Acme", "Web");
    const fake = createFakeGitHub({
      "Acme/Web": {
        commitActivity: [{ status: 202, data: {} }],
        openIssues: 2,
      },
    });

    const { repos, totals } = await callerFor(fake).github.stats({ clientId });

    expect(repos[0]).toMatchObject({ status: "computing", error: null });
    expect(repos[0].metrics?.weeks).toBeNull();
    expect(repos[0].metrics?.issuesOpen).toBe(2);
    expect(totals?.weeks).toBeNull();
    // The first call and the two retries.
    expect(
      fake.request.mock.calls.filter(([, route]) =>
        route.endsWith("/stats/commit_activity"),
      ),
    ).toHaveLength(3);
  });

  it("marks only the failing repo, keeping the others and the totals", async () => {
    await linkRepo("Acme", "Gone");
    await linkRepo("Acme", "Limited");
    await linkRepo("Acme", "Web");
    const fake = createFakeGitHub({
      "Acme/Gone": {
        failure: Object.assign(new Error("Not Found"), { status: 404 }),
      },
      "Acme/Limited": {
        failure: Object.assign(new Error("rate limit"), {
          status: 403,
          response: { headers: { "x-ratelimit-remaining": "0" } },
        }),
      },
      "Acme/Web": { commitActivity: [ACTIVITY], openIssues: 9 },
    });

    const { repos, totals } = await callerFor(fake).github.stats({ clientId });

    expect(
      repos.map(({ name, status, error }) => ({ name, status, error })),
    ).toEqual([
      { name: "Gone", status: "error", error: "github.repoUnavailable" },
      { name: "Limited", status: "error", error: "github.rateLimited" },
      { name: "Web", status: "ready", error: null },
    ]);
    expect(repos[0].metrics).toBeNull();
    expect(totals?.issuesOpen).toBe(9);
  });

  it("has no totals when every repo failed or none is linked", async () => {
    expect(
      await callerFor(createFakeGitHub()).github.stats({ clientId }),
    ).toEqual({ repos: [], totals: null });

    await linkRepo("Acme", "Gone");
    const fake = createFakeGitHub({
      "Acme/Gone": { failure: Object.assign(new Error("x"), { status: 500 }) },
    });
    const { repos, totals } = await callerFor(fake).github.stats({ clientId });

    expect(repos[0]).toMatchObject({
      status: "error",
      error: "github.requestFailed",
    });
    expect(totals).toBeNull();
  });

  it("reads each repo once an hour: a second call makes no GitHub request", async () => {
    await linkRepo("Acme", "Web");
    const fake = createFakeGitHub({
      "Acme/Web": { commitActivity: [ACTIVITY] },
    });
    const caller = callerFor(fake);

    const first = await caller.github.stats({ clientId });
    const requests = fake.request.mock.calls.length;
    vi.setSystemTime("2026-06-17T12:59:00Z");
    const second = await caller.github.stats({ clientId });

    expect(requests).toBeGreaterThan(0);
    expect(fake.request.mock.calls).toHaveLength(requests);
    expect(second).toEqual(first);

    vi.setSystemTime("2026-06-17T13:01:00Z");
    await caller.github.stats({ clientId });
    expect(fake.request.mock.calls).toHaveLength(requests * 2);
  });

  it("keeps the metrics that answered when one request fails, and says which are unavailable", async () => {
    await linkRepo("Acme", "Web");
    const fake = createFakeGitHub({
      "Acme/Web": {
        commitActivity: [ACTIVITY],
        pulls: PULLS,
        openIssues: 5,
        closedIssues: 12,
        failRoutes: {
          "GET /repos/{owner}/{repo}/pulls": Object.assign(new Error("x"), {
            status: 500,
          }),
        },
      },
    });

    const { repos, totals } = await callerFor(fake).github.stats({ clientId });

    expect(repos[0]).toMatchObject({
      status: "ready",
      warning: "github.requestFailed",
    });
    expect(repos[0].metrics).toMatchObject({
      prsOpened: null,
      prsMerged: null,
      medianHoursToMerge: null,
      issuesOpen: 5,
      issuesClosed: 12,
      unavailable: ["pullRequests"],
    });
    expect(repos[0].metrics?.weeks?.[11].commits).toBe(7);
    expect(totals).toMatchObject({
      prsOpened: null,
      unavailable: ["pullRequests"],
    });
  });

  it("sums a metric over the repos that could give it", async () => {
    await linkRepo("Acme", "Api");
    await linkRepo("Acme", "Web");
    const fake = createFakeGitHub({
      "Acme/Api": {
        openIssues: 2,
        failRoutes: {
          "GET /search/issues": Object.assign(new Error("x"), { status: 422 }),
        },
      },
      "Acme/Web": { openIssues: 4, closedIssues: 1 },
    });

    const { repos, totals } = await callerFor(fake).github.stats({ clientId });

    expect(repos[0].metrics?.unavailable).toEqual(["issues"]);
    expect(totals).toMatchObject({
      issuesOpen: 4,
      issuesClosed: 1,
      unavailable: [],
    });
  });

  it("makes one round of requests for calls that come at the same time", async () => {
    await linkRepo("Acme", "Web");
    const fake = createFakeGitHub(
      { "Acme/Web": { commitActivity: [ACTIVITY] } },
      { delayMs: 5 },
    );
    const caller = callerFor(fake);

    await Promise.all([
      caller.github.stats({ clientId }),
      caller.github.stats({ clientId }),
      caller.github.stats({ clientId }),
    ]);

    // Info, commit activity, pulls and the two issue counts.
    expect(fake.request).toHaveBeenCalledTimes(5);
  });

  it("fetches at most 3 repos at a time", async () => {
    const names = ["a", "b", "c", "d", "e", "f"];
    for (const name of names) await linkRepo("Acme", name);
    const fake = createFakeGitHub({}, { delayMs: 5 });

    const { repos } = await callerFor(fake).github.stats({ clientId });

    expect(repos).toHaveLength(6);
    // Five requests per repo, three repos at once.
    expect(fake.stats.maxInFlight).toBeLessThanOrEqual(15);
    expect(fake.stats.maxInFlight).toBeGreaterThan(5);
  });

  it("forgets a repo's cached stats when it is unlinked", async () => {
    const row = await linkRepo("Acme", "Web");
    const fake = createFakeGitHub({
      "Acme/Web": { commitActivity: [ACTIVITY] },
    });
    const caller = callerFor(fake);
    await caller.github.stats({ clientId });
    const requests = fake.request.mock.calls.length;

    await caller.github.unlink({ id: row.id });
    await linkRepo("Acme", "Web");
    await caller.github.stats({ clientId });

    expect(fake.request.mock.calls).toHaveLength(requests * 2);
  });

  it("doesn't cache a failure", async () => {
    await linkRepo("Acme", "Web");
    const repos: Record<string, FakeRepo> = {
      "Acme/Web": { failure: Object.assign(new Error("x"), { status: 500 }) },
    };
    const caller = callerFor(createFakeGitHub(repos));
    await caller.github.stats({ clientId });

    delete repos["Acme/Web"].failure;
    const { repos: after } = await caller.github.stats({ clientId });

    expect(after[0].status).toBe("ready");
  });
});

describe("owner only and configuration", () => {
  it("rejects a call without a session with UNAUTHORIZED and any other user with FORBIDDEN", async () => {
    const fake = createFakeGitHub();
    const calls = (caller: ReturnType<typeof callerFor>) => [
      () => caller.github.installationRepos(),
      () => caller.github.link({ clientId, owner: "Acme", name: "Web" }),
      () => caller.github.unlink({ id: crypto.randomUUID() }),
      () => caller.github.stats({ clientId }),
    ];

    for (const call of calls(callerFor(fake, null))) {
      await expect(call()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    }
    for (const call of calls(callerFor(fake, { ...OWNER, email: "x@y.com" }))) {
      await expect(call()).rejects.toMatchObject({ code: "FORBIDDEN" });
    }
    expect(fake.request).not.toHaveBeenCalled();
  });

  it("answers SERVICE_UNAVAILABLE github.notConfigured when the App isn't configured", async () => {
    const caller = callerFor(null);
    const notConfigured = {
      code: "SERVICE_UNAVAILABLE",
      message: "github.notConfigured",
    };

    await expect(caller.github.installationRepos()).rejects.toMatchObject(
      notConfigured,
    );
    await expect(
      caller.github.link({ clientId, owner: "Acme", name: "Web" }),
    ).rejects.toMatchObject(notConfigured);
    await expect(caller.github.stats({ clientId })).rejects.toMatchObject(
      notConfigured,
    );
  });
});
