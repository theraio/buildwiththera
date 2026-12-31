"use client";

import { TRPCClientError } from "@trpc/client";
import { useState } from "react";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import { getErrorMessage } from "~/utils/error-message";
import PortalPageList from "../portal-page-list";
import PortalSignIn from "../portal-sign-in";
import type { PortalGateProps } from "./types";

// What the portal answers when there's no client session for this slug: none at all, the owner's
// session, a client of someone else, or a slug nobody has. All look the same to the visitor.
const SIGNED_OUT_CODES = [
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "BAD_REQUEST",
];

export default function PortalGate({ slug, focusSignIn }: PortalGateProps) {
  const invalidate = useInvalidate();
  // Which view just replaced the other, so the new one takes focus (never on the first load).
  const [arrived, setArrived] = useState<"signed-in" | "signed-out" | null>(
    focusSignIn ? "signed-out" : null,
  );
  const { data: pages, error } = trpc.portal.pages.useQuery(
    { slug },
    { retry: false, refetchOnWindowFocus: false },
  );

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
        onSignedIn={async () => {
          setArrived("signed-in");
          await invalidate(trpc.portal.pages, { slug });
        }}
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
      onSignedOut={async () => {
        setArrived("signed-out");
        await invalidate(trpc.portal.pages, { slug });
      }}
    />
  );
}
