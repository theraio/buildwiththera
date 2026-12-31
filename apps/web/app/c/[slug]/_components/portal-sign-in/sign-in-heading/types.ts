import type { SignInStep } from "~/app/c/[slug]/_components/portal-sign-in/types";

export interface SignInHeadingProps {
  step: SignInStep;
  focusOnMount: boolean;
}
