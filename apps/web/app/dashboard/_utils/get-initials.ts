/**
 * Gets up to two initials of a name, for an avatar fallback.
 *
 * @param name - A person's or client's name.
 * @returns The first letters of its first two words, uppercased (`"?"` for a blank name).
 */
export function getInitials(name: string): string {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("");

  return initials ? initials.toUpperCase() : "?";
}
