"use client";

import { useState } from "react";
import { Button, ConditionalContainer } from "~/components/ui";
import { ROUTES } from "~/app/_constants/routes";
import { authClient } from "~/widgets/auth/client";
import { LOGIN_COPY } from "./constants";
import type { LoginCardProps } from "./types";

export default function LoginCard({ hasError = false }: LoginCardProps) {
  const [isPending, setIsPending] = useState(false);

  async function handleGoogle() {
    setIsPending(true);
    // Leaves for Google on success; only a failure to start comes back here.
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: ROUTES.DASHBOARD,
      // Better Auth adds `?error=…` when Google or the owner check refuses the sign-in.
      errorCallbackURL: ROUTES.LOGIN,
    });
    if (error) setIsPending(false);
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-6 rounded-2xl border border-border bg-card p-8 text-card-foreground">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          {LOGIN_COPY.title}
        </h1>
        <p className="text-sm text-muted-foreground">{LOGIN_COPY.subtitle}</p>
      </div>
      <ConditionalContainer conditional={hasError}>
        <p role="alert" className="text-sm text-foreground">
          {LOGIN_COPY.error}
        </p>
      </ConditionalContainer>
      <Button
        type="button"
        size="lg"
        disabled={isPending}
        onClick={handleGoogle}
      >
        {LOGIN_COPY.google}
      </Button>
    </div>
  );
}
