"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ROUTES } from "~/app/_constants/routes";
import { ThemeToggle } from "~/components/theme-toggle";
import { Avatar, Button, Popover } from "~/components/ui";
import { authClient } from "~/widgets/auth/client";
import { FOCUS_RING } from "~/utils/focus-ring";
import { getInitials } from "../../_utils/get-initials";
import type { UserMenuProps } from "./types";

export default function UserMenu({ name, email }: UserMenuProps) {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    setIsSigningOut(true);
    await authClient.signOut();
    // A full refresh drops every cached server render of the guarded area.
    router.replace(ROUTES.LOGIN);
    router.refresh();
  }

  return (
    <Popover
      side="top"
      align="start"
      contentLabel="Account"
      contentClassName="flex w-72 flex-col gap-3"
      trigger={
        <button
          type="button"
          aria-label="Account menu"
          className={`flex w-full min-w-0 items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-accent/60 ${FOCUS_RING}`}
        >
          <Avatar
            size="sm"
            fallback={getInitials(name)}
            fallbackClassName="bg-secondary text-xs font-semibold text-secondary-foreground"
          />
          <span
            title={name}
            className="min-w-0 flex-1 truncate text-sm font-medium text-foreground"
          >
            {name}
          </span>
        </button>
      }
    >
      <div className="min-w-0">
        <p
          title={name}
          className="truncate text-sm font-semibold text-foreground"
        >
          {name}
        </p>
        <p title={email} className="truncate text-xs text-muted-foreground">
          {email}
        </p>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
        <span className="text-xs text-muted-foreground">Theme</span>
        <ThemeToggle />
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={isSigningOut}
        onClick={handleSignOut}
      >
        Sign out
      </Button>
    </Popover>
  );
}
