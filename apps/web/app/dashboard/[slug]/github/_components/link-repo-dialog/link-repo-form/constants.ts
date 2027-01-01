import { GITHUB_ERRORS } from "@thera/contracts/github";
import { z } from "zod";

export const LINK_REPO_SCHEMA = z.object({
  repo: z.string().min(1, GITHUB_ERRORS.repoMissing),
});
