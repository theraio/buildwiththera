import { CLIENT_ERRORS } from "@thera/contracts/clients";
import {
  GITHUB_ERRORS,
  githubStatsInputSchema,
  githubStatsSchema,
  installationRepoSchema,
  linkRepoInputSchema,
  linkedRepoSchema,
  unlinkRepoInputSchema,
  type GithubRepoStats,
} from "@thera/contracts/github";
import { TRPCError } from "@trpc/server";
import { asc, eq } from "drizzle-orm";
import { client } from "../db/schemas/client.ts";
import { githubRepo } from "../db/schemas/github-repo.ts";
import { isUniqueViolation } from "../db/utils.ts";
import { ownerProcedure, router } from "../trpc/trpc.ts";
import type { Context } from "../trpc/types.ts";
import { MAX_CONCURRENT_REPOS } from "./constants.ts";
import { listInstallationRepos } from "./installations.ts";
import { evictRepoData, getRepoData } from "./stats.ts";
import type { GitHub } from "./types.ts";
import { getErrorKey, getTotals, mapWithLimit } from "./utils.ts";

/** The GitHub client, or `SERVICE_UNAVAILABLE` when the App isn't configured. */
function requireGitHub(ctx: Pick<Context, "github">): GitHub {
  if (!ctx.github) {
    throw new TRPCError({
      code: "SERVICE_UNAVAILABLE",
      message: GITHUB_ERRORS.notConfigured,
    });
  }
  return ctx.github;
}

/** Lists the App's repos; GitHub failing is a gateway error, never its raw message. */
async function getInstallationRepos(github: GitHub) {
  try {
    return await listInstallationRepos(github);
  } catch {
    throw new TRPCError({
      code: "BAD_GATEWAY",
      message: GITHUB_ERRORS.requestFailed,
    });
  }
}

export const githubRouter = router({
  installationRepos: ownerProcedure
    .output(installationRepoSchema.array())
    .query(({ ctx }) => getInstallationRepos(requireGitHub(ctx))),

  link: ownerProcedure
    .input(linkRepoInputSchema)
    .output(linkedRepoSchema)
    .mutation(async ({ ctx, input }) => {
      const github = requireGitHub(ctx);
      const [owner] = await ctx.db
        .select({ id: client.id })
        .from(client)
        .where(eq(client.id, input.clientId));
      if (!owner) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: CLIENT_ERRORS.notFound,
        });
      }

      const repo = (await getInstallationRepos(github)).find(
        (candidate) =>
          candidate.owner.toLowerCase() === input.owner.toLowerCase() &&
          candidate.name.toLowerCase() === input.name.toLowerCase(),
      );
      if (!repo) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: GITHUB_ERRORS.repoNotFound,
        });
      }

      try {
        const [linked] = await ctx.db
          .insert(githubRepo)
          .values({
            clientId: input.clientId,
            owner: repo.owner,
            name: repo.name,
            installationId: repo.installationId,
          })
          .returning();
        return linked;
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: GITHUB_ERRORS.alreadyLinked,
          });
        }
        throw error;
      }
    }),

  unlink: ownerProcedure
    .input(unlinkRepoInputSchema)
    .output(unlinkRepoInputSchema)
    .mutation(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .delete(githubRepo)
        .where(eq(githubRepo.id, input.id))
        .returning({
          id: githubRepo.id,
          owner: githubRepo.owner,
          name: githubRepo.name,
        });
      if (!row) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: GITHUB_ERRORS.notFound,
        });
      }
      evictRepoData(row.owner, row.name);
      return { id: row.id };
    }),

  stats: ownerProcedure
    .input(githubStatsInputSchema)
    .output(githubStatsSchema)
    .query(async ({ ctx, input }) => {
      const github = requireGitHub(ctx);
      const rows = await ctx.db
        .select()
        .from(githubRepo)
        .where(eq(githubRepo.clientId, input.clientId))
        .orderBy(asc(githubRepo.owner), asc(githubRepo.name));
      const now = new Date();

      const results = await mapWithLimit(
        rows,
        MAX_CONCURRENT_REPOS,
        async (row) => {
          try {
            return { row, data: await getRepoData(github, row, now) };
          } catch (error) {
            return { row, data: null, error: getErrorKey(error) };
          }
        },
      );

      const repos: GithubRepoStats[] = results.map((result) => {
        const { id, owner, name } = result.row;
        if (!result.data) {
          return {
            id,
            owner,
            name,
            status: "error",
            error: result.error ?? GITHUB_ERRORS.requestFailed,
            warning: null,
            metrics: null,
          };
        }
        return {
          id,
          owner,
          name,
          status: result.data.metrics.weeks ? "ready" : "computing",
          error: null,
          warning: result.data.warning,
          metrics: result.data.metrics,
        };
      });

      return {
        repos,
        totals: getTotals(results.flatMap(({ data }) => (data ? [data] : []))),
      };
    }),
});
