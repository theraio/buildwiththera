"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { getPortalPath } from "~/app/_utils/get-portal-path";
import SignOutButton from "~/app/c/[slug]/_components/sign-out-button";
import { SIGNED_OUT_PARAM } from "~/app/c/[slug]/_constants/signed-out";
import { BlockContentRenderer } from "~/components/widgets/block-content-renderer";
import { createFileUrlResolver } from "~/utils/file-url";
import { FOCUS_RING } from "~/utils/focus-ring";
import { createTrpcClient } from "~/widgets/trpc/client";
import type { PortalPageViewProps } from "./types";

export default function PortalPageView({ slug, page }: PortalPageViewProps) {
  const router = useRouter();

  const resolveFileUrl = useMemo(() => {
    const client = createTrpcClient();
    return createFileUrlResolver(
      async (fileId) =>
        (await client.portal.fileUrl.query({ slug, pageId: page.id, fileId }))
          .url,
    );
  }, [slug, page.id]);

  function handleSignedOut() {
    router.replace(`${getPortalPath(slug)}?${SIGNED_OUT_PARAM}=1`);
  }

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <Link
          href={getPortalPath(slug)}
          className={`rounded-sm text-sm text-muted-foreground underline-offset-4 hover:underline ${FOCUS_RING}`}
        >
          Back to shared pages
        </Link>
        <SignOutButton onSignedOut={handleSignedOut} />
      </div>
      <article className="flex flex-col gap-6">
        <h1 className="text-4xl font-semibold tracking-tight break-words">
          {page.title}
        </h1>
        <BlockContentRenderer
          blocks={page.content}
          resolveFileUrl={resolveFileUrl}
          aria-label={`${page.title}, content`}
        />
      </article>
    </>
  );
}
