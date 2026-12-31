"use client";

import { useState } from "react";
import { ConditionalContainer } from "~/components/ui";
import CodeStep from "./code-step";
import EmailStep from "./email-step";
import SignInHeading from "./sign-in-heading";
import SignInStatus from "./sign-in-status";
import type { PortalSignInProps, SignInStep } from "./types";
import { getSentMessage } from "./utils";

export default function PortalSignIn({
  focusHeading,
  onSignedIn,
}: PortalSignInProps) {
  const [step, setStep] = useState<SignInStep>("email");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");
  const [isReturning, setIsReturning] = useState(false);

  function handleCodeSent(address: string) {
    setEmail(address);
    setStatus(getSentMessage(address));
    setStep("code");
  }

  function handleChangeEmail() {
    setStatus("");
    setIsReturning(true);
    setStep("email");
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6 rounded-2xl border border-border bg-card p-8 text-card-foreground">
      <SignInHeading step={step} focusOnMount={focusHeading} />
      <SignInStatus message={status} />
      <ConditionalContainer conditional={step === "email"}>
        <EmailStep
          defaultEmail={email}
          focusField={isReturning}
          onCodeSent={handleCodeSent}
        />
      </ConditionalContainer>
      <ConditionalContainer conditional={step === "code"}>
        <CodeStep
          email={email}
          onSignedIn={onSignedIn}
          onStatusChange={setStatus}
          onChangeEmail={handleChangeEmail}
        />
      </ConditionalContainer>
    </div>
  );
}
