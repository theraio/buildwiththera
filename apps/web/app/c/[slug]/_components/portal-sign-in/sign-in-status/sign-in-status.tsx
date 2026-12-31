import { STATUS_ID } from "~/app/c/[slug]/_components/portal-sign-in/constants";
import type { SignInStatusProps } from "./types";

export default function SignInStatus({ message }: SignInStatusProps) {
  return (
    <p
      id={STATUS_ID}
      role="status"
      aria-live="polite"
      className="text-sm text-foreground"
    >
      {message}
    </p>
  );
}
