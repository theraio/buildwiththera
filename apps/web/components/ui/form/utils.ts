/**
 * Finds what to focus for an invalid field: the field itself, or for a group (radios) the
 * member that takes the tab stop.
 *
 * @param field - The element marked `aria-invalid`.
 * @returns The element to call `focus()` on.
 */
export function getFocusTarget(field: HTMLElement): HTMLElement {
  if (field.tabIndex >= 0) return field;

  return field.querySelector<HTMLElement>('[tabindex="0"]') ?? field;
}

/**
 * Finds the message to show for a field's error. A list field (labels) reports the problems of
 * its items as an array, one slot per item, so the first one with a message stands for them all.
 *
 * @param error - The field's error from react-hook-form.
 * @returns The message, or `undefined` when the field has no error.
 */
export function getFieldErrorMessage(error: unknown): string | undefined {
  if (!error || typeof error !== "object") return undefined;
  if ("message" in error && typeof error.message === "string")
    return error.message;
  if (!Array.isArray(error)) return undefined;
  for (const item of error) {
    const message = getFieldErrorMessage(item);
    if (message) return message;
  }
  return undefined;
}
