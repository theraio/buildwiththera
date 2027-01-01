import type { GithubMetrics, GithubRepoStats } from "@thera/contracts/github";
import type { UnlinkableRepo } from "~/app/dashboard/[slug]/github/_components/unlink-repo-dialog/types";

export interface RepoCardsProps {
  repos: GithubRepoStats[];
  /** The sum over all repos, or `null` when there is nothing to sum. */
  totals: GithubMetrics | null;
  onUnlink: (repo: UnlinkableRepo) => void;
}
