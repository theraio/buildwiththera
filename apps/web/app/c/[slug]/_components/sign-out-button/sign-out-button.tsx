"use client";

import { useState } from "react";
import { Button } from "~/components/ui";
import { authClient } from "~/widgets/auth/client";
import type { SignOutButtonProps } from "./types";

export default function SignOutButton({ onSignedOut }: SignOutButtonProps) {
  const [isPending, setIsPending] = useState(false);

  async function handleClick() {
    setIsPending(true);
    // Ends the session on the server (the cookie alone isn't what makes someone signed in).
    await authClient.signOut();
    setIsPending(false);
    await onSignedOut();
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={isPending}
      onClick={() => void handleClick()}
    >
      Sign out
    </Button>
  );
}
