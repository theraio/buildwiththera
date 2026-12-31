export interface PortalSignInProps {
  /** Moves focus to the heading on arrival (after signing out), so the new view is announced. */
  focusHeading: boolean;
  /** Called once the code was accepted and the session cookie is set. */
  onSignedIn: () => void | Promise<void>;
}

export type SignInStep = "email" | "code";

/** What Better Auth's client returns when a call fails. */
export type AuthError = { status?: number; code?: string } | null | undefined;
