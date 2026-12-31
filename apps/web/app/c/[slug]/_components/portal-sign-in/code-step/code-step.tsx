"use client";

import { useState } from "react";
import { Button, Form } from "~/components/ui";
import { useForm } from "~/hooks/use-form";
import { authClient } from "~/widgets/auth/client";
import {
  INSTRUCTION_ID,
  STATUS_ID,
} from "~/app/c/[slug]/_components/portal-sign-in/constants";
import {
  getResentMessage,
  getSendErrorKey,
  getSignInErrorKey,
  getSignInMessage,
} from "~/app/c/[slug]/_components/portal-sign-in/utils";
import { CODE_LABEL, CODE_SCHEMA } from "./constants";
import type { CodeFormValues, CodeStepProps } from "./types";

export default function CodeStep({
  email,
  onSignedIn,
  onStatusChange,
  onChangeEmail,
}: CodeStepProps) {
  const [isResending, setIsResending] = useState(false);
  const form = useForm({ schema: CODE_SCHEMA, defaultValues: { code: "" } });
  const isBusy = form.formState.isSubmitting || isResending;

  async function handleSubmit({ code }: CodeFormValues) {
    const { error } = await authClient.signIn.emailOtp({ email, otp: code });
    if (error) {
      form.setError("code", { message: getSignInErrorKey(error) });
      return;
    }
    await onSignedIn();
  }

  async function resendCode() {
    form.clearErrors("code");
    onStatusChange("");
    setIsResending(true);
    const { error } = await authClient.emailOtp.sendVerificationOtp({
      email,
      type: "sign-in",
    });
    setIsResending(false);
    if (error) {
      form.setError("code", { message: getSendErrorKey(error) });
      return;
    }
    onStatusChange(getResentMessage(email));
    form.reset();
    form.setFocus("code");
  }

  function handleResend() {
    void resendCode();
  }

  return (
    <Form
      form={form}
      onSubmit={handleSubmit}
      getErrorMessage={getSignInMessage}
      className="flex flex-col gap-4"
    >
      <Form.Input
        name="code"
        label={CODE_LABEL}
        aria-describedby={`${INSTRUCTION_ID} ${STATUS_ID}`}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        spellCheck={false}
        autoFocus
      />
      <Button type="submit" disabled={isBusy}>
        Sign in
      </Button>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isBusy}
          onClick={handleResend}
        >
          Send a new code
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isBusy}
          onClick={onChangeEmail}
        >
          Use a different email
        </Button>
      </div>
    </Form>
  );
}
