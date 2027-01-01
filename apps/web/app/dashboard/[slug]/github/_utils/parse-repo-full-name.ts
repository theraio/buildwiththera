import type { RepoName } from "~/app/dashboard/[slug]/github/_types/repo-name";

/**
 * Splits a repository's `owner/name` into its parts. Neither a GitHub login nor a repository name
 * can hold a slash, so the first one separates them.
 *
 * @param fullName - The repository as `owner/name`.
 * @returns The owner and the name.
 */
export function parseRepoFullName(fullName: string): RepoName {
  const [owner, name] = fullName.split("/");
  return { owner, name };
}
