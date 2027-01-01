import { ConditionalContainer } from "~/components/ui";
import StatsCard from "~/app/dashboard/[slug]/github/_components/stats-card";
import RepoCard from "./repo-card";
import type { RepoCardsProps } from "./types";
import { getTotalsNote } from "./utils";

export default function RepoCards({ repos, totals, onUnlink }: RepoCardsProps) {
  return (
    <>
      <ConditionalContainer conditional={repos.length === 0}>
        <p className="rounded-2xl border border-border p-6 text-sm text-muted-foreground">
          No repositories linked yet. Link one the GitHub App can see to follow
          its commits, pull requests and issues.
        </p>
      </ConditionalContainer>
      <ConditionalContainer conditional={repos.length > 1 && Boolean(totals)}>
        <StatsCard
          title="All repositories"
          status={totals?.weeks ? "ready" : "computing"}
          error={null}
          metrics={totals}
          note={getTotalsNote(repos)}
        />
      </ConditionalContainer>
      {repos.map((repo) => (
        <RepoCard key={repo.id} repo={repo} onUnlink={onUnlink} />
      ))}
    </>
  );
}
