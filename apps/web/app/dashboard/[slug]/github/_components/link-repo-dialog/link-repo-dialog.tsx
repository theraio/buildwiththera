"use client";

import { useRef } from "react";
import { ConditionalContainer, Dialog } from "~/components/ui";
import { getErrorMessage } from "~/utils/error-message";
import { trpc } from "~/widgets/trpc/client";
import { LINK_DESCRIPTION } from "./constants";
import LinkRepoForm from "./link-repo-form";
import type { LinkRepoDialogProps } from "./types";
import { getRepoOptions } from "./utils";

export default function LinkRepoDialog({
  clientId,
  linked,
  open,
  onOpenChange,
  onLinked,
}: LinkRepoDialogProps) {
  const repos = trpc.github.installationRepos.useQuery(undefined, {
    enabled: open,
  });
  const options = getRepoOptions(repos.data ?? [], linked);
  const isLoaded = !repos.isPending && !repos.error;
  const linkedRef = useRef<string>(null);

  function handleClose() {
    onOpenChange(false);
  }

  function handleLinked(fullName: string) {
    linkedRef.current = fullName;
    handleClose();
  }

  function handleCloseAutoFocus() {
    const fullName = linkedRef.current;
    if (!fullName) return;
    linkedRef.current = null;
    onLinked(fullName);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      onCloseAutoFocus={handleCloseAutoFocus}
      title="Link repository"
      description={LINK_DESCRIPTION}
    >
      <ConditionalContainer conditional={repos.isPending}>
        <div
          role="status"
          className="h-11 rounded-md bg-muted motion-safe:animate-pulse"
        >
          <span className="sr-only">Loading repositories</span>
        </div>
      </ConditionalContainer>
      <ConditionalContainer conditional={Boolean(repos.error)}>
        <p role="alert" className="text-sm text-foreground">
          {getErrorMessage(repos.error?.message)}
        </p>
      </ConditionalContainer>
      <ConditionalContainer conditional={isLoaded && options.length === 0}>
        <p className="text-sm text-muted-foreground">
          The GitHub App isn&apos;t installed on any repository yet. Install it
          on the account that owns the client&apos;s repositories, then open
          this dialog again.
        </p>
      </ConditionalContainer>
      <ConditionalContainer conditional={isLoaded && options.length > 0}>
        <LinkRepoForm
          clientId={clientId}
          options={options}
          onClose={handleClose}
          onLinked={handleLinked}
        />
      </ConditionalContainer>
    </Dialog>
  );
}
