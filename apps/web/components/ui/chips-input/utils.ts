/**
 * Splits what the user typed into the chips it holds and the text still being typed. A comma
 * ends a chip, so "bug, ui, de" holds `bug` and `ui` and leaves `de` in the field.
 *
 * @param text - The field's text.
 * @returns The finished chips (trimmed, none empty) and the unfinished rest.
 */
export function splitChips(text: string): { done: string[]; rest: string } {
  const parts = text.split(",");
  const rest = parts.pop() ?? "";

  return {
    done: parts.map((part) => part.trim()).filter(Boolean),
    rest,
  };
}
