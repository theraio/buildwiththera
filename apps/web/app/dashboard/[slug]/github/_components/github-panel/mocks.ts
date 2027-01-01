import type { GithubMetrics, GithubStats } from "@thera/contracts/github";
import { COMMIT_WEEKS_MOCK } from "~/app/dashboard/[slug]/github/_components/commit-chart/mocks";

export const METRICS_MOCK: GithubMetrics = {
  weeks: COMMIT_WEEKS_MOCK,
  prsOpened: 8,
  prsMerged: 6,
  medianHoursToMerge: 6.5,
  issuesOpen: 3,
  issuesClosed: 21,
  lastActivityAt: new Date().toISOString(),
  unavailable: [],
};

export const STATS_MOCK: GithubStats = {
  repos: [
    {
      id: "r1",
      owner: "acme",
      name: "web",
      status: "ready",
      error: null,
      warning: null,
      metrics: METRICS_MOCK,
    },
  ],
  totals: METRICS_MOCK,
};

export const INSTALLATION_REPOS_MOCK = [
  {
    owner: "acme",
    name: "web",
    installationId: 1,
    private: false,
    defaultBranch: "main",
  },
  {
    owner: "acme",
    name: "api",
    installationId: 1,
    private: true,
    defaultBranch: "main",
  },
];
