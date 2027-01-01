import { z } from "zod";
import {
  GITHUB_ERRORS,
  GITHUB_METRIC_GROUPS,
  GITHUB_OWNER_PATTERN,
  GITHUB_REPO_NAME_PATTERN,
  GITHUB_REPO_STATUSES,
  MAX_GITHUB_OWNER_LENGTH,
  MAX_GITHUB_REPO_NAME_LENGTH,
} from "./constants.ts";

const ownerSchema = z
  .string({ error: GITHUB_ERRORS.ownerInvalid })
  .regex(GITHUB_OWNER_PATTERN, GITHUB_ERRORS.ownerInvalid)
  .max(MAX_GITHUB_OWNER_LENGTH, GITHUB_ERRORS.ownerInvalid);

const repoNameSchema = z
  .string({ error: GITHUB_ERRORS.nameInvalid })
  .regex(GITHUB_REPO_NAME_PATTERN, GITHUB_ERRORS.nameInvalid)
  .max(MAX_GITHUB_REPO_NAME_LENGTH, GITHUB_ERRORS.nameInvalid)
  .refine((name) => name !== "." && name !== "..", GITHUB_ERRORS.nameInvalid);

export const installationRepoSchema = z.object({
  owner: z.string(),
  name: z.string(),
  installationId: z.number().int(),
  private: z.boolean(),
  defaultBranch: z.string(),
});

export const linkRepoInputSchema = z.object({
  clientId: z.uuid(GITHUB_ERRORS.idInvalid),
  owner: ownerSchema,
  name: repoNameSchema,
});

export const unlinkRepoInputSchema = z.object({
  id: z.uuid(GITHUB_ERRORS.idInvalid),
});

export const githubStatsInputSchema = z.object({
  clientId: z.uuid(GITHUB_ERRORS.idInvalid),
});

export const linkedRepoSchema = z.object({
  id: z.uuid(),
  clientId: z.uuid(),
  owner: z.string(),
  name: z.string(),
  installationId: z.number().int(),
});

export const commitWeekSchema = z.object({
  /** The week's Sunday, `YYYY-MM-DD` (UTC). */
  weekStart: z.string(),
  commits: z.number().int(),
});

export const githubMetricsSchema = z.object({
  /** Oldest first; `null` while GitHub still computes them, or when `unavailable` has `commits`. */
  weeks: commitWeekSchema.array().nullable(),
  /** `null` when `unavailable` has `pullRequests`; the same goes for the other counts below. */
  prsOpened: z.number().int().nullable(),
  prsMerged: z.number().int().nullable(),
  /** Hours from open to merge, median over the PRs merged in the window; `null` when none. */
  medianHoursToMerge: z.number().nullable(),
  issuesOpen: z.number().int().nullable(),
  issuesClosed: z.number().int().nullable(),
  /** ISO moment of the last push; `null` for an empty repository or when `unavailable` has `activity`. */
  lastActivityAt: z.string().nullable(),
  /** Groups GitHub failed to answer: the rest of the metrics are still good. */
  unavailable: z.enum(GITHUB_METRIC_GROUPS).array(),
});

export const githubRepoStatsSchema = z.object({
  id: z.uuid(),
  owner: z.string(),
  name: z.string(),
  status: z.enum(GITHUB_REPO_STATUSES),
  /** An error key when `status` is `error`. */
  error: z.string().nullable(),
  /** An error key when some of the metrics are `unavailable`; the others are still good. */
  warning: z.string().nullable(),
  /** `null` when `status` is `error`. */
  metrics: githubMetricsSchema.nullable(),
});

export const githubStatsSchema = z.object({
  repos: githubRepoStatsSchema.array(),
  /** Sums over the repos that answered; `null` when none did. */
  totals: githubMetricsSchema.nullable(),
});
