"use client";

import type { AddAccessInput } from "@thera/contracts/access";
import { Button, Form } from "~/components/ui";
import { useToast } from "~/hooks/use-toast";
import { getErrorMessage } from "~/utils/error-message";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import { EMAIL_FIELD_ERRORS } from "./constants";
import type { AccessAddFormProps } from "./types";

export default function AccessAddForm({ clientId, form }: AccessAddFormProps) {
  const invalidate = useInvalidate();
  const toast = useToast();

  const addAccess = trpc.access.add.useMutation({
    onSuccess: async () => {
      toast.success("Access added");
      form.resetField("email");
      await invalidate(trpc.access.list, { clientId });
      form.setFocus("email");
    },
    onError: (error) => {
      const field = EMAIL_FIELD_ERRORS.includes(error.message)
        ? "email"
        : "root";

      form.setError(field, { message: error.message });
    },
  });

  function handleSubmit(values: AddAccessInput) {
    addAccess.mutate(values);
  }

  return (
    <Form
      form={form}
      onSubmit={handleSubmit}
      getErrorMessage={getErrorMessage}
      className="flex flex-col gap-3"
    >
      <Form.Input
        name="email"
        label="Add an email"
        type="email"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
      />
      <Form.Error />
      <div>
        <Button type="submit" disabled={addAccess.isPending}>
          Add email
        </Button>
      </div>
    </Form>
  );
}
