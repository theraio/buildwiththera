export interface PortalGateProps {
  slug: string;
  /** Arrived after signing out elsewhere (a page view): the sign-in heading takes focus. */
  focusSignIn: boolean;
}

export type PortalArrival = "signed-in" | "signed-out";
