"use client";

import { trpc } from "~/widgets/trpc/client";
import { getErrorMessage } from "~/app/dashboard/_utils/get-error-message";
import PageEditorForm from "../page-editor-form";
import type { PageEditorProps } from "./types";

export default function PageEditor({ pageId }: PageEditorProps) {
  // Always fetched fresh, never from a cache: the editor keeps what it starts with, so a stale
  // copy (a page edited, left and reopened with the back button) would be saved over newer edits.
  const { data: page, error } = trpc.page.get.useQuery(
    { id: pageId },
    {
      gcTime: 0,
      staleTime: 0,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
  );

  if (error) {
    return (
      <p role="alert" className="text-sm text-foreground">
        {getErrorMessage(error.message)}
      </p>
    );
  }
  if (!page) {
    return (
      <div
        role="status"
        aria-label="Loading page"
        className="mx-auto h-64 w-full max-w-4xl animate-pulse rounded-lg bg-muted"
      />
    );
  }

  return <PageEditorForm key={page.id} page={page} />;
}
