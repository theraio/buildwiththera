"use client";

import { GITHUB_ERRORS } from "@thera/contracts/github";
import LinkedRepos from "~/app/dashboard/[slug]/github/_components/linked-repos";
import SetupHint from "~/app/dashboard/[slug]/github/_components/setup-hint";
import StatsError from "~/app/dashboard/[slug]/github/_components/stats-error";
import StatsLoading from "~/app/dashboard/[slug]/github/_components/stats-loading";
import { getErrorMessage } from "~/utils/error-message";
import { trpc } from "~/widgets/trpc/client";
import type { GithubPanelProps } from "./types";
import { shouldRetryStats } from "./utils";

export default function GithubPanel({ clientId }: GithubPanelProps) {
  const stats = trpc.github.stats.useQuery(
    { clientId },
    { retry: shouldRetryStats },
  );

  function handleRetry() {
    void stats.refetch();
  }

  if (stats.isPending) return <StatsLoading />;

  if (stats.error?.message === GITHUB_ERRORS.notConfigured) {
    return <SetupHint />;
  }

  if (stats.error) {
    return (
      <StatsError
        message={getErrorMessage(stats.error.message)}
        onRetry={handleRetry}
      />
    );
  }

  return <LinkedRepos clientId={clientId} stats={stats.data} />;
}
