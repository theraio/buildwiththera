import { GITHUB_ERRORS } from "@thera/contracts/github";
import { MAX_STATS_RETRIES } from "./constants";

/**
 * Decides whether a failed statistics request is tried again. A server without the GitHub App
 * never answers differently, so it isn't.
 *
 * @param failures - How many times the request has failed so far.
 * @param error - The last failure.
 * @returns Whether to try again.
 */
export function shouldRetryStats(
  failures: number,
  error: { message: string },
): boolean {
  return (
    error.message !== GITHUB_ERRORS.notConfigured &&
    failures < MAX_STATS_RETRIES
  );
}
