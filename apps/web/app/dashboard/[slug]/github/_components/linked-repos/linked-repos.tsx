"use client";

import { useRef, useState } from "react";
import LinkRepoDialog from "~/app/dashboard/[slug]/github/_components/link-repo-dialog";
import UnlinkRepoDialog from "~/app/dashboard/[slug]/github/_components/unlink-repo-dialog";
import type { UnlinkableRepo } from "~/app/dashboard/[slug]/github/_components/unlink-repo-dialog/types";
import { getRepoFullName } from "~/app/dashboard/[slug]/github/_utils/get-repo-full-name";
import { PlusIcon } from "~/components/icons";
import { Button } from "~/components/ui";
import { cn } from "~/utils/cn";
import { FOCUS_RING } from "~/utils/focus-ring";
import RepoCards from "./repo-cards";
import type { LinkedReposProps } from "./types";

export default function LinkedRepos({ clientId, stats }: LinkedReposProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [unlinking, setUnlinking] = useState<UnlinkableRepo | null>(null);
  const [announcement, setAnnouncement] = useState("");

  function handleOpenLink() {
    setLinkOpen(true);
  }

  function handleLinked(fullName: string) {
    setAnnouncement(`Linked ${fullName}.`);
  }

  function handleCloseUnlink() {
    setUnlinking(null);
  }

  function handleUnlinked(fullName: string) {
    setAnnouncement(`Unlinked ${fullName}.`);
    headingRef.current?.focus();
  }

  return (
    <div className="flex flex-col gap-6">
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <div className="flex items-center justify-between gap-4">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className={cn(
            "rounded-md text-base font-semibold text-foreground",
            FOCUS_RING,
          )}
        >
          Repositories
        </h2>
        <Button type="button" size="sm" onClick={handleOpenLink}>
          <PlusIcon />
          Link repository
        </Button>
      </div>
      <RepoCards
        repos={stats.repos}
        totals={stats.totals}
        onUnlink={setUnlinking}
      />
      <LinkRepoDialog
        clientId={clientId}
        linked={stats.repos.map(getRepoFullName)}
        open={linkOpen}
        onOpenChange={setLinkOpen}
        onLinked={handleLinked}
      />
      <UnlinkRepoDialog
        repo={unlinking}
        onClose={handleCloseUnlink}
        onUnlinked={handleUnlinked}
      />
    </div>
  );
}
