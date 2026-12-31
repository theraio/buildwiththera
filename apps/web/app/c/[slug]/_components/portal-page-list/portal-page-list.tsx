"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { getPortalPagePath } from "~/app/_utils/get-portal-path";
import { ConditionalContainer } from "~/components/ui";
import { formatDate } from "~/utils/date";
import { FOCUS_RING_INSET } from "~/utils/focus-ring";
import SignOutButton from "~/app/c/[slug]/_components/sign-out-button";
import { KIND_LABELS } from "./constants";
import type { PortalPageListProps } from "./types";

export default function PortalPageList({
  slug,
  pages,
  focusHeading,
  onSignedOut,
}: PortalPageListProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (focusHeading) headingRef.current?.focus();
  }, [focusHeading]);

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-semibold tracking-tight outline-none"
        >
          Shared with you
        </h1>
        <SignOutButton onSignedOut={onSignedOut} />
      </div>
      <ConditionalContainer conditional={pages.length === 0}>
        <p className="rounded-2xl border border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground">
          Nothing has been shared with you yet. Check back soon.
        </p>
      </ConditionalContainer>
      <ConditionalContainer conditional={pages.length > 0}>
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {pages.map((page) => (
            <li key={page.id}>
              <Link
                href={getPortalPagePath(slug, page.id)}
                className={`flex items-center justify-between gap-4 px-4 py-3 text-card-foreground transition-colors hover:bg-secondary ${FOCUS_RING_INSET}`}
              >
                <span className="flex min-w-0 flex-col">
                  <span
                    title={page.title}
                    className="truncate text-sm font-medium"
                  >
                    {page.title}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {KIND_LABELS[page.kind]}
                  </span>
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  Updated {formatDate(new Date(page.updatedAt))}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </ConditionalContainer>
    </>
  );
}
