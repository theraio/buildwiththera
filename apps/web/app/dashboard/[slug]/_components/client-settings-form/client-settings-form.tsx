"use client";

import {
  CLIENT_ERRORS,
  updateClientInputSchema,
} from "@thera/contracts/clients";
import { joinPath } from "@thera/contracts/routes";
import { useRouter } from "next/navigation";
import { Button, Form } from "~/components/ui";
import { useForm } from "~/hooks/use-form";
import { useToast } from "~/hooks/use-toast";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import { getErrorMessage } from "../../../_utils/get-error-message";
import { getWorkspacePath } from "../../../_utils/paths";
import { STATUS_ITEMS } from "./constants";
import type { ClientSettingsFormProps } from "./types";

export default function ClientSettingsForm({
  client,
}: ClientSettingsFormProps) {
  const router = useRouter();
  const invalidate = useInvalidate();
  const toast = useToast();
  // `id` is no field: it rides along in the form values for the schema.
  const form = useForm({
    schema: updateClientInputSchema,
    defaultValues: {
      id: client.id,
      name: client.name,
      contactEmail: client.contactEmail,
      status: client.status,
      slug: client.slug,
    },
  });

  const updateClient = trpc.client.update.useMutation({
    onSuccess: async (updated) => {
      toast.success("Client updated");
      // Leave the old URL before refetching it: the client is no longer there.
      if (updated.slug !== client.slug) {
        router.replace(joinPath(getWorkspacePath(updated.slug), "settings"));
      }
      await Promise.all([
        invalidate(trpc.client.list),
        invalidate(trpc.client.get, { slug: client.slug }),
      ]);
    },
    onError: (error) => {
      const isSlugError =
        error.message === CLIENT_ERRORS.slugTaken ||
        error.message === CLIENT_ERRORS.slugReserved;

      form.setError(isSlugError ? "slug" : "root", { message: error.message });
    },
  });

  return (
    <Form
      form={form}
      onSubmit={(values) => updateClient.mutate(values)}
      getErrorMessage={getErrorMessage}
      className="flex flex-col gap-4"
    >
      <Form.Input name="name" label="Name" />
      <Form.Input name="contactEmail" label="Contact email" type="email" />
      <Form.RadioGroup
        name="status"
        label="Status"
        orientation="horizontal"
        items={STATUS_ITEMS}
      />
      <Form.Input
        name="slug"
        label="URL slug"
        autoCapitalize="none"
        spellCheck={false}
      />
      <Form.Error />
      <div>
        <Button type="submit" disabled={updateClient.isPending}>
          Save changes
        </Button>
      </div>
    </Form>
  );
}
