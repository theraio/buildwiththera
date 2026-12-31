"use client";

import { accessEmailSchema } from "@thera/contracts/access";
import { useEffect, useRef, useState, type FormEvent } from "react";
import FormField from "~/components/form-field";
import { Button } from "~/components/ui";
import { useFocusFirstInvalid } from "~/hooks/use-focus-first-invalid";
import { authClient } from "~/widgets/auth/client";
import {
  CODE_FIELD_ID,
  EMAIL_FIELD_ID,
  INSTRUCTION_ID,
  STATUS_ID,
  MESSAGES,
  OTP_LENGTH,
} from "./constants";
import type { PortalSignInProps, SignInStep } from "./types";
import { getSendErrorMessage, getSignInErrorMessage } from "./utils";

export default function PortalSignIn({
  focusHeading,
  onSignedIn,
}: PortalSignInProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const { formRef, focusFirstInvalid } = useFocusFirstInvalid();
  const [step, setStep] = useState<SignInStep>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [emailError, setEmailError] = useState<string>();
  const [codeError, setCodeError] = useState<string>();
  const [status, setStatus] = useState("");
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    if (focusHeading) headingRef.current?.focus();
  }, [focusHeading]);

  // The step's field takes focus once React has rendered it.
  useEffect(() => {
    if (step === "code") codeRef.current?.focus();
  }, [step]);

  /**
   * Asks for a code; the answer is the same whether or not the email has access.
   * Returns the error text to show, or `null` once the code was requested.
   */
  async function requestCode(address: string, message: string) {
    setIsPending(true);
    const { error } = await authClient.emailOtp.sendVerificationOtp({
      email: address,
      type: "sign-in",
    });
    setIsPending(false);
    if (error) {
      setStatus("");
      return getSendErrorMessage(error);
    }
    setStatus(message);
    return null;
  }

  async function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEmailError(undefined);

    const parsed = accessEmailSchema.safeParse(email);
    if (!parsed.success) {
      setEmailError(MESSAGES.emailInvalid);
      focusFirstInvalid();
      return;
    }

    setEmail(parsed.data);
    const failure = await requestCode(parsed.data, MESSAGES.sent(parsed.data));
    if (failure) {
      setEmailError(failure);
      focusFirstInvalid();
      return;
    }
    setCode("");
    setCodeError(undefined);
    setStep("code");
  }

  async function handleCodeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCodeError(undefined);

    const digits = code.replace(/\s/g, "");
    if (!new RegExp(`^\\d{${OTP_LENGTH}}$`).test(digits)) {
      setCodeError(MESSAGES.codeInvalid);
      focusFirstInvalid();
      return;
    }

    setIsPending(true);
    const { error } = await authClient.signIn.emailOtp({ email, otp: digits });
    if (error) {
      setIsPending(false);
      setCodeError(getSignInErrorMessage(error));
      focusFirstInvalid();
      return;
    }
    await onSignedIn();
    setIsPending(false);
  }

  async function handleResend() {
    setCodeError(undefined);
    setStatus("");
    const failure = await requestCode(email, MESSAGES.resent(email));
    if (failure) {
      setCodeError(failure);
      focusFirstInvalid();
    } else {
      setCode("");
      codeRef.current?.focus();
    }
  }

  function handleChangeEmail() {
    setStep("email");
    setStatus("");
    setCodeError(undefined);
    // After the email step renders.
    setTimeout(() => emailRef.current?.focus(), 0);
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6 rounded-2xl border border-border bg-card p-8 text-card-foreground">
      <div className="flex flex-col gap-2">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-lg font-semibold outline-none"
        >
          {step === "email" ? "Sign in to your portal" : "Check your email"}
        </h1>
        <p id={INSTRUCTION_ID} className="text-sm text-muted-foreground">
          {step === "email"
            ? "Enter your email and we'll send you a one-time code."
            : "Enter the code we emailed you."}
        </p>
      </div>

      {/* Always mounted, so a change in its text is announced. */}
      <p
        id={STATUS_ID}
        role="status"
        aria-live="polite"
        className="text-sm text-foreground"
      >
        {status}
      </p>

      {step === "email" ? (
        <form
          ref={formRef}
          noValidate
          onSubmit={(event) => void handleEmailSubmit(event)}
          className="flex flex-col gap-4"
        >
          <FormField
            ref={emailRef}
            id={EMAIL_FIELD_ID}
            label="Email"
            type="email"
            autoComplete="email"
            aria-describedby={INSTRUCTION_ID}
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={emailError}
          />
          <Button type="submit" disabled={isPending}>
            Send code
          </Button>
        </form>
      ) : (
        <form
          ref={formRef}
          noValidate
          onSubmit={(event) => void handleCodeSubmit(event)}
          className="flex flex-col gap-4"
        >
          <FormField
            ref={codeRef}
            id={CODE_FIELD_ID}
            label={`${OTP_LENGTH}-digit code`}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            aria-describedby={`${INSTRUCTION_ID} ${STATUS_ID}`}
            spellCheck={false}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            error={codeError}
          />
          <Button type="submit" disabled={isPending}>
            Sign in
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => void handleResend()}
            >
              Send a new code
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={handleChangeEmail}
            >
              Use a different email
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
