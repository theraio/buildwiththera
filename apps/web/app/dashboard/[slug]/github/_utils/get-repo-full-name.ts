import type { RepoName } from "~/app/dashboard/[slug]/github/_types/repo-name";

/**
 * Joins a repository's owner and name the way GitHub shows it.
 *
 * @param repo - The repository's owner and name.
 * @returns `owner/name`.
 */
export function getRepoFullName({ owner, name }: RepoName): string {
  return `${owner}/${name}`;
}
