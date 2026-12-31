"use client";

import { useEffect, useRef } from "react";
import { INSTRUCTION_ID } from "~/app/c/[slug]/_components/portal-sign-in/constants";
import { HEADINGS, INSTRUCTIONS } from "./constants";
import type { SignInHeadingProps } from "./types";

export default function SignInHeading({
  step,
  focusOnMount,
}: SignInHeadingProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (focusOnMount) headingRef.current?.focus();
  }, [focusOnMount]);

  return (
    <div className="flex flex-col gap-2">
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="text-lg font-semibold outline-none"
      >
        {HEADINGS[step]}
      </h1>
      <p id={INSTRUCTION_ID} className="text-sm text-muted-foreground">
        {INSTRUCTIONS[step]}
      </p>
    </div>
  );
}
