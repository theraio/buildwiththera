import type { GithubRepoStats } from "@thera/contracts/github";
import type { UnlinkableRepo } from "~/app/dashboard/[slug]/github/_components/unlink-repo-dialog/types";

export interface RepoCardProps {
  repo: GithubRepoStats;
  onUnlink: (repo: UnlinkableRepo) => void;
}
