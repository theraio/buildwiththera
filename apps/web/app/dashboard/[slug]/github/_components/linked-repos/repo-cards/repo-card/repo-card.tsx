import StatsCard from "~/app/dashboard/[slug]/github/_components/stats-card";
import { getRepoFullName } from "~/app/dashboard/[slug]/github/_utils/get-repo-full-name";
import { Button } from "~/components/ui";
import type { RepoCardProps } from "./types";

export default function RepoCard({ repo, onUnlink }: RepoCardProps) {
  const fullName = getRepoFullName(repo);

  function handleUnlink() {
    onUnlink(repo);
  }

  return (
    <StatsCard
      title={fullName}
      status={repo.status}
      error={repo.error}
      warning={repo.warning}
      metrics={repo.metrics}
      action={
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={`Unlink ${fullName}`}
          onClick={handleUnlink}
        >
          Unlink
        </Button>
      }
    />
  );
}
