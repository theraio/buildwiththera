import { getRepoFullName } from "~/app/dashboard/[slug]/github/_utils/get-repo-full-name";
import type { UnlinkableRepo } from "./types";

/**
 * Words what unlinking a repository does, for the dialog's description.
 *
 * @param repo - The repository to unlink, or `null` while the dialog is closed.
 * @returns The description, or `undefined` when there is no repository.
 */
export function getUnlinkDescription(
  repo: UnlinkableRepo | null,
): string | undefined {
  if (!repo) return undefined;
  return `This stops showing ${getRepoFullName(repo)} for this client. The repository on GitHub isn't touched.`;
}
