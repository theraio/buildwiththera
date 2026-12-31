export interface SignOutButtonProps {
  /** Called once the session is gone, to leave the signed-in view. */
  onSignedOut: () => void | Promise<void>;
}
