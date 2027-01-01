import type { RemovableAccess } from "./types";

/**
 * Words what removing an email's access does, for the dialog's description.
 *
 * @param access - The email to remove, or `null` while the dialog is closed.
 * @returns The description, or `undefined` when there is no email.
 */
export function getRemoveAccessDescription(
  access: RemovableAccess | null,
): string | undefined {
  if (!access) return undefined;
  return `${access.email} will be signed out and won't be able to open this client's portal. This can't be undone, but you can add the email again.`;
}
