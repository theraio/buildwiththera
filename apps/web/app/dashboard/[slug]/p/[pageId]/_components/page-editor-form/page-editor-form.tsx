"use client";

import {
  MAX_TITLE_LENGTH,
  pageTitleInputSchema,
  SHAREABLE_PAGE_KINDS,
  type PageTitleInput,
} from "@thera/contracts/pages";
import { useMemo, useRef, useState } from "react";
import {
  blocksToMarkdown,
  LazyRichTextEditor,
} from "~/components/widgets/rich-text-editor";
import { Button, ConditionalContainer, Form } from "~/components/ui";
import { useForm } from "~/hooks/use-form";
import { useToast } from "~/hooks/use-toast";
import { createTrpcClient, trpc, useInvalidate } from "~/widgets/trpc/client";
import SaveStatus from "~/app/dashboard/_components/save-status";
import { getErrorMessage } from "~/app/dashboard/_utils/get-error-message";
import { useAutosave } from "~/app/dashboard/_hooks/use-autosave";
import { usePageTitle } from "../../_hooks/use-page-title";
import { createFileUrlResolver } from "../../_utils/create-file-url-resolver";
import {
  downloadMarkdown,
  getMarkdownFileName,
} from "../../_utils/download-markdown";
import { uploadFile } from "../../_utils/upload-file";
import ShareToggle from "../share-toggle";
import type { PageEditorFormProps, PagePatch } from "./types";

export default function PageEditorForm({ page }: PageEditorFormProps) {
  const toast = useToast();
  const invalidate = useInvalidate();
  const form = useForm({
    schema: pageTitleInputSchema,
    defaultValues: { title: page.title },
  });
  const titleInvalid = Boolean(form.formState.errors.title);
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
    invalid: titleInvalid,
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

  function handleValidTitle({ title }: PageTitleInput) {
    savedTitleRef.current = title;
    setPageTitle(title);
    schedule({ title });
  }

  // A blank title is never saved: leaving the field puts the last good one back.
  function handleTitleBlur() {
    if (titleInvalid) form.reset({ title: savedTitleRef.current });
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

  const isShareable = (SHAREABLE_PAGE_KINDS as readonly string[]).includes(
    page.kind,
  );

  // `ph-no-capture`: PostHog never records or autocaptures the page's title or content.
  return (
    <div className="ph-no-capture mx-auto flex w-full max-w-4xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SaveStatus
          status={status}
          invalid={titleInvalid}
          onRetry={() => void flush()}
        />
        <div className="flex flex-wrap items-center gap-3">
          <ConditionalContainer conditional={isShareable}>
            <ShareToggle
              shared={shared}
              pending={setPageShared.isPending}
              onToggle={() =>
                setPageShared.mutate({ id: page.id, shared: !shared })
              }
            />
          </ConditionalContainer>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleExport()}
          >
            Export .md
          </Button>
        </div>
      </div>
      <Form
        form={form}
        onSubmit={() => flush()}
        onValidChange={handleValidTitle}
        getErrorMessage={getErrorMessage}
      >
        <Form.Input
          name="title"
          label="Page title"
          hideLabel
          maxLength={MAX_TITLE_LENGTH}
          onBlur={handleTitleBlur}
          className="h-auto border-transparent px-0 py-2 text-4xl font-semibold tracking-tight"
        />
      </Form>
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
