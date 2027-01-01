import type { GithubRepoStats } from "@thera/contracts/github";

export type UnlinkableRepo = Pick<GithubRepoStats, "id" | "owner" | "name">;

export interface UnlinkRepoDialogProps {
  /** The repository to unlink, or `null` while the dialog is closed. */
  repo: UnlinkableRepo | null;
  onClose: () => void;
  /** Called with the repo's `owner/name` after it is unlinked, so the page can put focus somewhere that still exists. */
  onUnlinked: (fullName: string) => void;
}
