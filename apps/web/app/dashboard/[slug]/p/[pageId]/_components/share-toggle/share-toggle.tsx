"use client";

import { useId } from "react";
import { Button, ConditionalContainer } from "~/components/ui";
import type { ShareToggleProps } from "./types";

export default function ShareToggle({
  shared,
  pending,
  onToggle,
}: ShareToggleProps) {
  const hintId = useId();

  return (
    <div className="flex items-center gap-2">
      {/* aria-disabled, not disabled: the button keeps keyboard focus while the change saves. */}
      <Button
        variant={shared ? "primary" : "outline"}
        size="sm"
        aria-pressed={shared}
        aria-describedby={hintId}
        aria-disabled={pending || undefined}
        aria-busy={pending || undefined}
        className="aria-disabled:opacity-50"
        onClick={() => {
          if (!pending) onToggle();
        }}
      >
        Shared
      </Button>
      <span id={hintId} className="text-xs text-muted-foreground">
        <ConditionalContainer conditional={shared}>
          The client will see this page in their portal.
        </ConditionalContainer>
        <ConditionalContainer conditional={!shared}>
          Not visible to the client. Turn on to share it in their portal.
        </ConditionalContainer>
      </span>
    </div>
  );
}
