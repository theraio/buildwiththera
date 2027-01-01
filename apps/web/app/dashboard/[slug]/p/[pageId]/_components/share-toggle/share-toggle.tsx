"use client";

import { useId } from "react";
import { ConditionalContainer } from "~/components/ui";
import { cn } from "~/utils/cn";
import { FOCUS_RING } from "~/utils/focus-ring";
import type { ShareToggleProps } from "./types";

export default function ShareToggle({
  shared,
  pending,
  onToggle,
}: ShareToggleProps) {
  const hintId = useId();

  function handleClick() {
    if (!pending) onToggle();
  }

  return (
    <div className="flex items-center gap-3">
      {/* aria-disabled, not disabled: the switch keeps keyboard focus while the change saves. */}
      <button
        type="button"
        role="switch"
        aria-checked={shared}
        aria-describedby={hintId}
        aria-disabled={pending || undefined}
        aria-busy={pending || undefined}
        onClick={handleClick}
        className={cn(
          "inline-flex items-center gap-2 rounded-full py-1 pr-1 text-sm font-medium text-foreground aria-disabled:opacity-50",
          FOCUS_RING,
        )}
      >
        <span
          aria-hidden
          className={cn(
            "inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors",
            shared ? "border-transparent bg-action" : "border-input",
          )}
        >
          <span
            className={cn(
              "size-3.5 rounded-full transition-transform duration-200 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none",
              shared
                ? "translate-x-4.5 bg-action-foreground"
                : "translate-x-0.5 bg-input",
            )}
          />
        </span>
        Share with client
      </button>
      <span
        id={hintId}
        className="text-xs text-muted-foreground max-sm:sr-only"
      >
        <ConditionalContainer conditional={shared}>
          Visible in their portal.
        </ConditionalContainer>
        <ConditionalContainer conditional={!shared}>
          Only you can see this page.
        </ConditionalContainer>
      </span>
    </div>
  );
}
