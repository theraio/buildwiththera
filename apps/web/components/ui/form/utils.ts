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
