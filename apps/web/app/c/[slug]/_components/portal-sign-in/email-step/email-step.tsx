"use client";

import { Button, Form } from "~/components/ui";
import { useForm } from "~/hooks/use-form";
import { authClient } from "~/widgets/auth/client";
import { INSTRUCTION_ID } from "~/app/c/[slug]/_components/portal-sign-in/constants";
import {
  getSendErrorKey,
  getSignInMessage,
} from "~/app/c/[slug]/_components/portal-sign-in/utils";
import { EMAIL_SCHEMA } from "./constants";
import type { EmailFormValues, EmailStepProps } from "./types";

export default function EmailStep({
  defaultEmail,
  focusField,
  onCodeSent,
}: EmailStepProps) {
  const form = useForm({
    schema: EMAIL_SCHEMA,
    defaultValues: { email: defaultEmail },
  });
  const { isSubmitting } = form.formState;

  async function handleSubmit({ email }: EmailFormValues) {
    const { error } = await authClient.emailOtp.sendVerificationOtp({
      email,
      type: "sign-in",
    });
    if (error) {
      form.setError("email", { message: getSendErrorKey(error) });
      return;
    }
    onCodeSent(email);
  }

  return (
    <Form
      form={form}
      onSubmit={handleSubmit}
      getErrorMessage={getSignInMessage}
      className="flex flex-col gap-4"
    >
      <Form.Input
        name="email"
        label="Email"
        aria-describedby={INSTRUCTION_ID}
        type="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        autoFocus={focusField}
      />
      <Button type="submit" disabled={isSubmitting}>
        Send code
      </Button>
    </Form>
  );
}
