"use client";

import { useState } from "react";
import { Button } from "~/components/ui";
import { authClient } from "~/widgets/auth/client";
import type { SignOutButtonProps } from "./types";

export default function SignOutButton({ onSignedOut }: SignOutButtonProps) {
  const [isPending, setIsPending] = useState(false);

  async function signOut() {
    setIsPending(true);
    await authClient.signOut();
    setIsPending(false);
    await onSignedOut();
  }

  function handleClick() {
    void signOut();
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={isPending}
      onClick={handleClick}
    >
      Sign out
    </Button>
  );
}
