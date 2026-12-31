import { MAX_TITLE_LENGTH } from "@thera/contracts/pages";

/**
 * Says what's wrong with a page title the user typed.
 *
 * @param value - The text in the title field.
 * @returns The message to show, or `undefined` when the title can be saved.
 */
export function getTitleError(value: string): string | undefined {
  const trimmed = value.trim();

  if (!trimmed) return "Title can't be empty";
  if (trimmed.length > MAX_TITLE_LENGTH) {
    return `Title can be up to ${MAX_TITLE_LENGTH} characters`;
  }
  return undefined;
}
