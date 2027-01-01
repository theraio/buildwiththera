import type { InstallationRepo } from "@thera/contracts/github";
import { getRepoFullName } from "~/app/dashboard/[slug]/github/_utils/get-repo-full-name";
import type { ComboboxOption } from "~/components/ui";
import { LINKED_SUFFIX, PRIVATE_SUFFIX } from "./constants";

/**
 * Turns the repositories the App can see into the picker's options. One already linked is shown
 * but can't be picked again.
 *
 * @param repos - The repositories the App is installed on.
 * @param linked - `owner/name` of the repositories already linked, in any letter case.
 * @returns One option per repository, valued `owner/name`.
 */
export function getRepoOptions(
  repos: InstallationRepo[],
  linked: string[],
): ComboboxOption[] {
  const linkedKeys = new Set(linked.map((fullName) => fullName.toLowerCase()));

  return repos.map((repo) => {
    const fullName = getRepoFullName(repo);
    const isLinked = linkedKeys.has(fullName.toLowerCase());

    return {
      value: fullName,
      label: `${fullName}${repo.private ? PRIVATE_SUFFIX : ""}${isLinked ? LINKED_SUFFIX : ""}`,
      disabled: isLinked,
    };
  });
}
