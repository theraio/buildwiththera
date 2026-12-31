"use client";

import { Button, Combobox, Dialog, Form } from "~/components/ui";
import { useForm } from "~/hooks/use-form";
import { getErrorMessage } from "~/utils/error-message";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import { LINK_REPO_SCHEMA } from "./constants";
import type { LinkRepoDialogProps } from "./types";
import type { z } from "zod";

export default function LinkRepoDialog({
  clientId,
  linked,
  open,
  onOpenChange,
  onLinked,
}: LinkRepoDialogProps) {
  const invalidate = useInvalidate();
  const form = useForm({
    schema: LINK_REPO_SCHEMA,
    defaultValues: { repo: "" },
  });
  const repos = trpc.github.installationRepos.useQuery(undefined, {
    enabled: open,
  });

  const link = trpc.github.link.useMutation({
    onSuccess: async (created) => {
      await invalidate(trpc.github.stats);
      handleOpenChange(false);
      onLinked(`${created.owner}/${created.name}`);
    },
    onError: (error) => form.setError("root", { message: error.message }),
  });

  function handleOpenChange(next: boolean) {
    onOpenChange(next);
    if (!next) form.reset();
  }

  function handleCancel() {
    handleOpenChange(false);
  }

  function handleSubmit({ repo }: z.output<typeof LINK_REPO_SCHEMA>) {
    if (link.isPending) return;
    const [owner, name] = repo.split("/");
    link.mutate({ clientId, owner, name });
  }

  const linkedKeys = new Set(linked.map((fullName) => fullName.toLowerCase()));
  const options = (repos.data ?? []).map((repo) => {
    const fullName = `${repo.owner}/${repo.name}`;
    const isLinked = linkedKeys.has(fullName.toLowerCase());
    return {
      value: fullName,
      label: `${fullName}${repo.private ? " · private" : ""}${isLinked ? " · linked" : ""}`,
      disabled: isLinked,
    };
  });

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Link repository"
      description="Pick a repository the GitHub App can see. Its statistics appear on this page."
    >
      {repos.isPending ? (
        <div role="status" className="h-11 animate-pulse rounded-md bg-muted">
          <span className="sr-only">Loading repositories</span>
        </div>
      ) : repos.error ? (
        <p role="alert" className="text-sm text-foreground">
          {getErrorMessage(repos.error.message)}
        </p>
      ) : options.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          The GitHub App isn&apos;t installed on any repository yet. Install it
          on the account that owns the client&apos;s repositories, then open
          this dialog again.
        </p>
      ) : (
        <Form
          form={form}
          onSubmit={handleSubmit}
          getErrorMessage={getErrorMessage}
          className="flex flex-col gap-4"
        >
          <Form.Field name="repo" label="Repository">
            {({ field, labelId, controlProps }) => (
              <Combobox
                options={options}
                value={field.value || null}
                onValueChange={(value) => field.onChange(value ?? "")}
                placeholder="Select a repository"
                searchPlaceholder="Search repositories"
                emptyMessage="No repository matches."
                {...controlProps}
                aria-labelledby={`${labelId} ${controlProps.id}`}
              />
            )}
          </Form.Field>
          <Form.Error />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={handleCancel}>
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
      )}
    </Dialog>
  );
}
