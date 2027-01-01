import type { GithubRepoStats } from "@thera/contracts/github";

function pluralize(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

/**
 * Tells which repositories the sum leaves out, or only partly covers.
 *
 * @param repos - The linked repositories.
 * @returns A sentence per problem, or `undefined` when every repository is fully in the sum.
 */
export function getTotalsNote(repos: GithubRepoStats[]): string | undefined {
  const answered = repos.filter((repo) => repo.status !== "error");
  const leftOut = repos.length - answered.length;
  const partial = answered.filter((repo) => repo.warning).length;
  const notes = [];

  if (leftOut > 0) {
    notes.push(
      `Without ${leftOut} ${pluralize(leftOut, "repository", "repositories")} GitHub couldn't read.`,
    );
  }
  if (partial > 0) {
    notes.push(
      `${partial} ${pluralize(partial, "repository has", "repositories have")} figures GitHub couldn't give, left out of those sums.`,
    );
  }

  return notes.length > 0 ? notes.join(" ") : undefined;
}
