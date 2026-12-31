"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { getPortalPath } from "~/app/_utils/get-portal-path";
import { SIGNED_OUT_PARAM } from "~/app/c/[slug]/_constants/signed-out";
import SignOutButton from "~/app/c/[slug]/_components/sign-out-button";
import { FOCUS_RING } from "~/utils/focus-ring";
import { BlockContentRenderer } from "~/components/widgets/block-content-renderer";
import { createFileUrlResolver } from "~/utils/file-url";
import { createTrpcClient } from "~/widgets/trpc/client";
import type { PortalPageViewProps } from "./types";

export default function PortalPageView({ slug, page }: PortalPageViewProps) {
  const router = useRouter();

  // One resolver per page, so a file shown twice reuses its link instead of asking again.
  const resolveFileUrl = useMemo(() => {
    const client = createTrpcClient();
    return createFileUrlResolver(
      async (fileId) =>
        (await client.portal.fileUrl.query({ slug, pageId: page.id, fileId }))
          .url,
    );
  }, [slug, page.id]);

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <Link
          href={getPortalPath(slug)}
          className={`rounded-sm text-sm text-muted-foreground underline-offset-4 hover:underline ${FOCUS_RING}`}
        >
          Back to shared pages
        </Link>
        <SignOutButton
          // The param makes the sign-in view take focus (the page you left is gone).
          onSignedOut={() =>
            router.replace(`${getPortalPath(slug)}?${SIGNED_OUT_PARAM}=1`)
          }
        />
      </div>
      <article className="flex flex-col gap-6">
        <h1 className="text-4xl font-semibold tracking-tight">{page.title}</h1>
        <BlockContentRenderer
          blocks={page.content}
          resolveFileUrl={resolveFileUrl}
          aria-label={`${page.title}, content`}
        />
      </article>
    </>
  );
}
