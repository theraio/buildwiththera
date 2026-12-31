/**
 * Splits what the user typed into the labels it holds and the text still being typed. A comma
 * ends a label, so "bug, ui, de" holds `bug` and `ui` and leaves `de` in the field.
 *
 * @param text - The field's text.
 * @returns The finished labels (trimmed, none empty) and the unfinished rest.
 */
export function splitLabels(text: string): { done: string[]; rest: string } {
  const parts = text.split(",");
  const rest = parts.pop() ?? "";

  return {
    done: parts.map((part) => part.trim()).filter(Boolean),
    rest,
  };
}
