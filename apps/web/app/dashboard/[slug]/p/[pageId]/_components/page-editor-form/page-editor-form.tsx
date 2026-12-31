"use client";

import { MAX_TITLE_LENGTH, SHAREABLE_PAGE_KINDS } from "@thera/contracts/pages";
import { useId, useMemo, useRef, useState } from "react";
import {
  blocksToMarkdown,
  LazyRichTextEditor,
} from "~/components/widgets/rich-text-editor";
import { Button, Input } from "~/components/ui";
import { useToast } from "~/hooks/use-toast";
import { createTrpcClient, trpc, useInvalidate } from "~/widgets/trpc/client";
import { getErrorMessage } from "~/app/dashboard/_utils/get-error-message";
import { useAutosave } from "../../_hooks/use-autosave";
import { usePageTitle } from "../../_hooks/use-page-title";
import { createFileUrlResolver } from "../../_utils/create-file-url-resolver";
import {
  downloadMarkdown,
  getMarkdownFileName,
} from "../../_utils/download-markdown";
import { getTitleError } from "../../_utils/get-title-error";
import { uploadFile } from "../../_utils/upload-file";
import SaveStatus from "../save-status";
import ShareToggle from "../share-toggle";
import type { PageEditorFormProps, PagePatch } from "./types";

export default function PageEditorForm({ page }: PageEditorFormProps) {
  const toast = useToast();
  const invalidate = useInvalidate();
  const [title, setTitle] = useState(page.title);
  const [titleError, setTitleError] = useState<string>();
  const titleErrorId = useId();
  const { setTitle: setPageTitle } = usePageTitle();
  const [shared, setShared] = useState(page.shared);
  // The latest document and title, for the export and for restoring a blanked title.
  const contentRef = useRef(page.content);
  const savedTitleRef = useRef(page.title);

  const updatePage = trpc.page.update.useMutation();
  const setPageShared = trpc.page.setShared.useMutation({
    onSuccess: async (updated) => {
      setShared(updated.shared);
      await invalidate(trpc.page.tree);
    },
    onError: (error) => toast.error(getErrorMessage(error.message)),
  });

  const { status, schedule, flush } = useAutosave<PagePatch>({
    save: async (patch) => {
      await updatePage.mutateAsync({ id: page.id, ...patch });
      // The sidebar's tree shows titles.
      if (patch.title !== undefined) await invalidate(trpc.page.tree);
    },
  });

  // BlockNote reads these once, when the editor is created: they must stay the same functions.
  const editorFiles = useMemo(() => {
    const client = createTrpcClient();
    return {
      uploadFile: async (file: File) => {
        try {
          return await uploadFile(file, {
            clientId: page.clientId,
            pageId: page.id,
          });
        } catch (error) {
          toast.error(
            getErrorMessage(error instanceof Error ? error.message : undefined),
          );
          throw error;
        }
      },
      resolveFileUrl: createFileUrlResolver(
        async (id) => (await client.file.url.query({ id })).url,
      ),
    };
    // `toast` only wraps the toaster, so a stale one behaves the same.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page.clientId, page.id]);

  function handleTitleChange(value: string) {
    setTitle(value);
    const error = getTitleError(value);
    setTitleError(error);
    // A blank or too long title isn't saved; the last good one stays.
    if (!error) {
      const trimmed = value.trim();
      savedTitleRef.current = trimmed;
      setPageTitle(trimmed);
      schedule({ title: trimmed });
    }
  }

  function handleTitleBlur() {
    if (!titleError) return;
    setTitle(savedTitleRef.current);
    setTitleError(undefined);
  }

  async function handleExport() {
    try {
      downloadMarkdown(
        getMarkdownFileName(savedTitleRef.current),
        await blocksToMarkdown(contentRef.current),
      );
    } catch {
      toast.error(getErrorMessage(undefined));
    }
  }

  // `ph-no-capture`: PostHog never records or autocaptures the page's title or content.
  return (
    <div className="ph-no-capture mx-auto flex w-full max-w-4xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SaveStatus
          status={status}
          titleInvalid={titleError !== undefined}
          onRetry={() => void flush()}
        />
        <div className="flex flex-wrap items-center gap-3">
          {(SHAREABLE_PAGE_KINDS as readonly string[]).includes(page.kind) && (
            <ShareToggle
              shared={shared}
              pending={setPageShared.isPending}
              onToggle={() =>
                setPageShared.mutate({ id: page.id, shared: !shared })
              }
            />
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleExport()}
          >
            Export .md
          </Button>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Input
          aria-label="Page title"
          aria-invalid={titleError ? true : undefined}
          aria-describedby={titleError ? titleErrorId : undefined}
          maxLength={MAX_TITLE_LENGTH}
          value={title}
          onChange={(event) => handleTitleChange(event.target.value)}
          onBlur={handleTitleBlur}
          className="h-auto border-transparent px-0 py-2 text-4xl font-semibold tracking-tight"
        />
        {titleError && (
          // Magenta text on white misses AA (see DESIGN.md): the invalid border and dot carry the colour.
          <p
            id={titleErrorId}
            role="alert"
            className="flex items-center gap-1.5 text-xs text-foreground"
          >
            <span
              aria-hidden
              className="size-1.5 shrink-0 rounded-full bg-destructive"
            />
            {titleError}
          </p>
        )}
      </div>
      <LazyRichTextEditor
        initialContent={page.content}
        onContentChange={(content) => {
          contentRef.current = content;
          schedule({ content });
        }}
        uploadFile={editorFiles.uploadFile}
        resolveFileUrl={editorFiles.resolveFileUrl}
        aria-label="Page content"
      />
    </div>
  );
}
