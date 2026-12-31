import type { SignInStep } from "~/app/c/[slug]/_components/portal-sign-in/types";

export const HEADINGS: Record<SignInStep, string> = {
  email: "Sign in to your portal",
  code: "Check your email",
};

export const INSTRUCTIONS: Record<SignInStep, string> = {
  email: "Enter your email and we'll send you a one-time code.",
  code: "Enter the code we emailed you.",
};
