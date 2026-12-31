"use client";

import { useRef } from "react";
import { FOCUS_RING } from "~/app/dashboard/_constants/focus-ring";
import { CheckIcon } from "~/components/icons";
import { Button, ConditionalContainer } from "~/components/ui";
import { cn } from "~/utils/cn";
import type { SaveStatusProps } from "./types";

export default function SaveStatus({
  status,
  titleInvalid = false,
  onRetry,
}: SaveStatusProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const hasFailed = status === "error";
  const isSaved = status === "saved" && !titleInvalid;
  const isSaving = status === "saving" && !titleInvalid;

  function handleRetry() {
    // The error (and this button) disappears once the retry starts: keep focus here, not on <body>.
    containerRef.current?.focus();
    onRetry();
  }

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      className={cn(
        "flex items-center gap-1.5 rounded-sm text-xs text-muted-foreground",
        FOCUS_RING,
      )}
    >
      {/* Only "Saved" is announced: "Saving…" on every pause in typing would be noise. The region
          stays mounted, so the change in its content is what gets read. */}
      <span
        role="status"
        aria-live="polite"
        className="flex items-center gap-1.5"
      >
        <ConditionalContainer conditional={isSaved}>
          <CheckIcon size={14} />
          Saved
        </ConditionalContainer>
      </span>
      <ConditionalContainer conditional={hasFailed}>
        <span role="alert" className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="size-1.5 shrink-0 rounded-full bg-destructive"
          />
          Error — your last changes aren&apos;t saved.
          <Button
            variant="link"
            size="sm"
            onClick={handleRetry}
            className="text-xs"
          >
            Retry
          </Button>
        </span>
      </ConditionalContainer>
      <ConditionalContainer conditional={!hasFailed && titleInvalid}>
        <span>Title not saved</span>
      </ConditionalContainer>
      <ConditionalContainer conditional={isSaving}>
        <span>Saving…</span>
      </ConditionalContainer>
    </div>
  );
}
