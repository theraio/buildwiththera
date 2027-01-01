import { z } from "zod";

export const installationsSchema = z
  .object({ id: z.number().int(), suspended_at: z.string().nullish() })
  .array();

export const installationReposSchema = z.object({
  repositories: z
    .object({
      name: z.string(),
      owner: z.object({ login: z.string() }),
      private: z.boolean(),
      default_branch: z.string(),
    })
    .array(),
});

export const repoSchema = z.object({ pushed_at: z.string().nullable() });

export const pullRequestsSchema = z
  .object({
    created_at: z.string(),
    updated_at: z.string(),
    merged_at: z.string().nullable(),
  })
  .array();

export const searchCountSchema = z.object({ total_count: z.number().int() });

export const commitActivitySchema = z
  .object({ week: z.number(), total: z.number().int() })
  .array();
