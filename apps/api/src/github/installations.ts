import type { InstallationRepo } from "@thera/contracts/github";
import { INSTALLATION_REPOS_CACHE_TTL_MS, PAGE_SIZE } from "./constants.ts";
import { paginate } from "./paginate.ts";
import { installationReposSchema, installationsSchema } from "./schemas.ts";
import type { GitHub } from "./types.ts";

// shortcut: in-memory cache, per process; a repo the App was just installed on can take up to a
// minute to show in the picker.
const cache = new WeakMap<
  GitHub,
  { promise: Promise<InstallationRepo[]>; expiresAt: number }
>();

/**
 * Lists every repository the App can see, across all its installations. `installationRepos` and
 * `link` share one list, reused for a minute (also by calls made while it loads).
 *
 * @param github - The GitHub client.
 * @returns The repos sorted by `owner/name`. Suspended installations are skipped.
 */
export function listInstallationRepos(
  github: GitHub,
): Promise<InstallationRepo[]> {
  const hit = cache.get(github);
  if (hit && hit.expiresAt > Date.now()) return hit.promise;

  const entry = {
    promise: fetchInstallationRepos(github),
    expiresAt: Date.now() + INSTALLATION_REPOS_CACHE_TTL_MS,
  };
  cache.set(github, entry);
  // A failure isn't kept.
  entry.promise.catch(() => {
    if (cache.get(github) === entry) cache.delete(github);
  });
  return entry.promise;
}

async function fetchInstallationRepos(
  github: GitHub,
): Promise<InstallationRepo[]> {
  const installations = (
    await paginate(async (page) =>
      installationsSchema.parse(
        (
          await github.request(null, "GET /app/installations", {
            per_page: PAGE_SIZE,
            page,
          })
        ).data,
      ),
    )
  ).filter((installation) => !installation.suspended_at);

  const perInstallation = await Promise.all(
    installations.map(
      async ({ id }) =>
        await paginate(async (page) =>
          installationReposSchema
            .parse(
              (
                await github.request(id, "GET /installation/repositories", {
                  per_page: PAGE_SIZE,
                  page,
                })
              ).data,
            )
            .repositories.map((repo) => ({
              owner: repo.owner.login,
              name: repo.name,
              installationId: id,
              private: repo.private,
              defaultBranch: repo.default_branch,
            })),
        ),
    ),
  );

  return perInstallation
    .flat()
    .sort(
      (a, b) =>
        a.owner.localeCompare(b.owner, "en") ||
        a.name.localeCompare(b.name, "en"),
    );
}
