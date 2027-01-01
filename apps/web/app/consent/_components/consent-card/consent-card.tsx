"use client";

import { useState } from "react";
import { Button, ConditionalContainer } from "~/components/ui";
import { getOAuthQuery } from "~/utils/oauth-query";
import { authClient } from "~/widgets/auth/client";
import {
  CONSENT_COPY,
  CONSENT_PATH,
  FORBIDDEN_STATUS,
  SCOPE_LABELS,
} from "./constants";
import type { ConsentCardProps } from "./types";

type Status = "idle" | "pending" | "forbidden" | "error";

export default function ConsentCard({ clientName, scopes }: ConsentCardProps) {
  const [status, setStatus] = useState<Status>("idle");

  async function submit(accept: boolean) {
    setStatus("pending");
    // On success the client follows the `redirect` the API answers with, so only a failure comes back.
    const { error } = await authClient.$fetch(CONSENT_PATH, {
      method: "POST",
      body: { accept, oauth_query: getOAuthQuery(window.location.search) },
    });
    if (error) {
      setStatus(error.status === FORBIDDEN_STATUS ? "forbidden" : "error");
    }
  }

  function handleAllow() {
    return submit(true);
  }

  function handleDeny() {
    return submit(false);
  }

  const canDecide = status !== "forbidden";

  return (
    <div className="flex w-full max-w-sm flex-col gap-6 rounded-2xl border border-border bg-card p-8 text-card-foreground">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          {CONSENT_COPY.title}
        </h1>
        <p className="text-sm text-muted-foreground">
          <strong className="font-semibold text-foreground">
            {clientName}
          </strong>{" "}
          {CONSENT_COPY.intro}
        </p>
      </div>
      <ConditionalContainer conditional={canDecide && scopes.length > 0}>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold">{CONSENT_COPY.scopesLabel}</p>
          <ul className="list-disc pl-5 text-sm text-muted-foreground">
            {scopes.map((scope) => (
              <li key={scope}>{SCOPE_LABELS[scope] ?? scope}</li>
            ))}
          </ul>
        </div>
      </ConditionalContainer>
      <ConditionalContainer conditional={status === "forbidden"}>
        <p role="alert" className="text-sm text-foreground">
          {CONSENT_COPY.forbidden}
        </p>
      </ConditionalContainer>
      <ConditionalContainer conditional={status === "error"}>
        <p role="alert" className="text-sm text-foreground">
          {CONSENT_COPY.error}
        </p>
      </ConditionalContainer>
      <ConditionalContainer conditional={canDecide}>
        <div className="flex flex-col gap-3">
          <Button
            type="button"
            size="lg"
            disabled={status === "pending"}
            onClick={handleAllow}
          >
            {CONSENT_COPY.allow}
          </Button>
          <Button
            type="button"
            size="lg"
            variant="outline"
            disabled={status === "pending"}
            onClick={handleDeny}
          >
            {CONSENT_COPY.deny}
          </Button>
        </div>
      </ConditionalContainer>
    </div>
  );
}
