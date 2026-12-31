"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ROUTES } from "~/app/_constants/routes";
import { Avatar, Button, Popover } from "~/components/ui";
import { authClient } from "~/widgets/auth/client";
import { FOCUS_RING } from "../../_constants/focus-ring";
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
      align="end"
      contentLabel="Account"
      contentClassName="flex w-64 flex-col gap-3"
      trigger={
        <button
          type="button"
          aria-label="Account menu"
          className={`rounded-full ${FOCUS_RING}`}
        >
          <Avatar
            size="sm"
            fallback={getInitials(name)}
            fallbackClassName="bg-secondary text-xs font-semibold text-secondary-foreground"
          />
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
