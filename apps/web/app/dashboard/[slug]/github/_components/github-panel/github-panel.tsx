"use client";

import { GITHUB_ERRORS, type GithubRepoStats } from "@thera/contracts/github";
import { useRef, useState } from "react";
import { FOCUS_RING } from "~/utils/focus-ring";
import { PlusIcon } from "~/components/icons";
import { Button } from "~/components/ui";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import { getErrorMessage } from "~/utils/error-message";
import LinkRepoDialog from "../link-repo-dialog";
import SetupHint from "../setup-hint";
import StatsCard from "../stats-card";
import UnlinkRepoDialog from "../unlink-repo-dialog";
import type { GithubPanelProps } from "./types";

/** Tells which repositories the sum leaves out, or only partly covers. */
function getTotalsNote(leftOut: number, partial: number): string | undefined {
  const notes = [
    leftOut > 0 &&
      `Without ${leftOut} ${leftOut === 1 ? "repository" : "repositories"} GitHub couldn't read.`,
    partial > 0 &&
      `${partial} ${partial === 1 ? "repository has" : "repositories have"} figures GitHub couldn't give, left out of those sums.`,
  ].filter(Boolean);
  return notes.length > 0 ? notes.join(" ") : undefined;
}

export default function GithubPanel({ clientId }: GithubPanelProps) {
  const invalidate = useInvalidate();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [unlinking, setUnlinking] = useState<GithubRepoStats>();
  const [unlinkError, setUnlinkError] = useState<string>();
  const [announcement, setAnnouncement] = useState("");
  // Set once an unlink went through: the closing dialog then sends focus to the heading.
  const unlinkedRef = useRef(false);

  const stats = trpc.github.stats.useQuery(
    { clientId },
    // Not configured is permanent: no point retrying it.
    {
      retry: (failures, error) =>
        error.message !== GITHUB_ERRORS.notConfigured && failures < 2,
    },
  );

  const unlink = trpc.github.unlink.useMutation({
    onSuccess: async () => {
      const name = unlinking ? `${unlinking.owner}/${unlinking.name}` : "";
      await invalidate(trpc.github.stats);
      unlinkedRef.current = true;
      closeUnlink();
      setAnnouncement(`Unlinked ${name}.`);
    },
    onError: (error) => setUnlinkError(getErrorMessage(error.message)),
  });

  function closeUnlink() {
    setUnlinking(undefined);
    setUnlinkError(undefined);
  }

  // The row (and the button that opened the dialog) is gone after an unlink: focus the list's
  // heading instead of letting it fall to the page.
  function handleUnlinkCloseAutoFocus(event: Event) {
    if (!unlinkedRef.current) return;
    unlinkedRef.current = false;
    event.preventDefault();
    headingRef.current?.focus();
  }

  if (stats.isPending) {
    return (
      <div role="status" className="flex flex-col gap-4">
        <span className="sr-only">Loading GitHub statistics</span>
        <div className="h-24 animate-pulse rounded-2xl bg-muted" />
        <div className="h-64 animate-pulse rounded-2xl bg-muted" />
      </div>
    );
  }

  if (stats.error?.message === GITHUB_ERRORS.notConfigured) {
    return <SetupHint />;
  }

  if (stats.error) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="alert" className="text-sm text-foreground">
          {getErrorMessage(stats.error.message)}
        </p>
        <Button variant="outline" size="sm" onClick={() => stats.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const { repos, totals } = stats.data;
  const answered = repos.filter((repo) => repo.status !== "error");
  const leftOut = repos.length - answered.length;
  const partial = answered.filter((repo) => repo.warning).length;

  return (
    <div className="flex flex-col gap-6">
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <div className="flex items-center justify-between gap-4">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className={`rounded-md text-base font-semibold text-foreground ${FOCUS_RING}`}
        >
          Repositories
        </h2>
        <Button type="button" size="sm" onClick={() => setLinkOpen(true)}>
          <PlusIcon />
          Link repository
        </Button>
      </div>

      {repos.length === 0 ? (
        <p className="rounded-2xl border border-border p-6 text-sm text-muted-foreground">
          No repositories linked yet. Link one the GitHub App can see to follow
          its commits, pull requests and issues.
        </p>
      ) : (
        <>
          {repos.length > 1 && totals && (
            <StatsCard
              title="All repositories"
              status={totals.weeks ? "ready" : "computing"}
              error={null}
              metrics={totals}
              note={getTotalsNote(leftOut, partial)}
            />
          )}
          {repos.map((repo) => (
            <StatsCard
              key={repo.id}
              title={`${repo.owner}/${repo.name}`}
              status={repo.status}
              error={repo.error}
              warning={repo.warning}
              metrics={repo.metrics}
              action={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={`Unlink ${repo.owner}/${repo.name}`}
                  onClick={() => setUnlinking(repo)}
                >
                  Unlink
                </Button>
              }
            />
          ))}
        </>
      )}

      <LinkRepoDialog
        clientId={clientId}
        linked={repos.map((repo) => `${repo.owner}/${repo.name}`)}
        open={linkOpen}
        onOpenChange={setLinkOpen}
        onLinked={(fullName) => setAnnouncement(`Linked ${fullName}.`)}
      />
      <UnlinkRepoDialog
        repo={unlinking}
        pending={unlink.isPending}
        error={unlinkError}
        onCloseAutoFocus={handleUnlinkCloseAutoFocus}
        onOpenChange={(open) => {
          if (!open) closeUnlink();
        }}
        onConfirm={() => unlinking && unlink.mutate({ id: unlinking.id })}
      />
    </div>
  );
}
