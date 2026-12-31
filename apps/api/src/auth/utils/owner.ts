/**
 * Whether an email is the owner's.
 *
 * @param email - The signed-in user's email.
 * @param ownerEmail - `OWNER_EMAIL`, lowercased, or `null` when none is configured (nobody is the owner).
 * @returns `true` for the owner.
 */
export function isOwnerEmail(
  email: string,
  ownerEmail: string | null,
): boolean {
  return ownerEmail !== null && email.toLowerCase() === ownerEmail;
}
