"use client";

import { TRPCClientError } from "@trpc/client";
import { useState } from "react";
import { getErrorMessage } from "~/utils/error-message";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import PortalPageList from "~/app/c/[slug]/_components/portal-page-list";
import PortalSignIn from "~/app/c/[slug]/_components/portal-sign-in";
import { SIGNED_OUT_CODES } from "./constants";
import type { PortalArrival, PortalGateProps } from "./types";

export default function PortalGate({ slug, focusSignIn }: PortalGateProps) {
  const invalidate = useInvalidate();
  const [arrived, setArrived] = useState<PortalArrival | null>(
    focusSignIn ? "signed-out" : null,
  );
  const { data: pages, error } = trpc.portal.pages.useQuery(
    { slug },
    { retry: false, refetchOnWindowFocus: false },
  );

  async function handleSignedIn() {
    setArrived("signed-in");
    await invalidate(trpc.portal.pages, { slug });
  }

  async function handleSignedOut() {
    setArrived("signed-out");
    await invalidate(trpc.portal.pages, { slug });
  }

  if (error) {
    const code =
      error instanceof TRPCClientError ? (error.data?.code ?? "") : "";
    if (!SIGNED_OUT_CODES.includes(code)) {
      return (
        <p role="alert" className="text-sm text-foreground">
          {getErrorMessage(error.message)}
        </p>
      );
    }

    return (
      <PortalSignIn
        focusHeading={arrived === "signed-out"}
        onSignedIn={handleSignedIn}
      />
    );
  }

  if (!pages) {
    return (
      <div
        role="status"
        className="h-48 rounded-2xl bg-muted motion-safe:animate-pulse"
      >
        <span className="sr-only">Loading</span>
      </div>
    );
  }

  return (
    <PortalPageList
      slug={slug}
      pages={pages}
      focusHeading={arrived === "signed-in"}
      onSignedOut={handleSignedOut}
    />
  );
}
