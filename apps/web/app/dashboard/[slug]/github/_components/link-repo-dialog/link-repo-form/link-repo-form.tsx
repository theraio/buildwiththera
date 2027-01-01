"use client";

import type { z } from "zod";
import { getRepoFullName } from "~/app/dashboard/[slug]/github/_utils/get-repo-full-name";
import { parseRepoFullName } from "~/app/dashboard/[slug]/github/_utils/parse-repo-full-name";
import { Button, Form } from "~/components/ui";
import { useForm } from "~/hooks/use-form";
import { getErrorMessage } from "~/utils/error-message";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import { LINK_REPO_SCHEMA } from "./constants";
import type { LinkRepoFormProps } from "./types";

export default function LinkRepoForm({
  clientId,
  options,
  onClose,
  onLinked,
}: LinkRepoFormProps) {
  const invalidate = useInvalidate();
  const form = useForm({
    schema: LINK_REPO_SCHEMA,
    defaultValues: { repo: "" },
  });

  const link = trpc.github.link.useMutation({
    onSuccess: async (created) => {
      await invalidate(trpc.github.stats);
      onLinked(getRepoFullName(created));
    },
    onError: (error) => form.setError("root", { message: error.message }),
  });

  function handleSubmit({ repo }: z.output<typeof LINK_REPO_SCHEMA>) {
    if (link.isPending) return;
    link.mutate({ clientId, ...parseRepoFullName(repo) });
  }

  return (
    <Form
      form={form}
      onSubmit={handleSubmit}
      getErrorMessage={getErrorMessage}
      className="flex flex-col gap-4"
    >
      <Form.Combobox
        name="repo"
        label="Repository"
        options={options}
        placeholder="Select a repository"
        searchPlaceholder="Search repositories"
        emptyMessage="No repository matches."
      />
      <Form.Error />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="submit"
          aria-disabled={link.isPending || undefined}
          className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
        >
          Link repository
        </Button>
      </div>
    </Form>
  );
}
