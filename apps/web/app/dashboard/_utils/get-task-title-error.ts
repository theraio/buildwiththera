import { taskTitleSchema } from "@thera/contracts/tasks";
import { getErrorMessage } from "./get-error-message";

/**
 * Says what's wrong with a task title the user typed.
 *
 * @param value - The text in the title field.
 * @returns The message to show, or `undefined` when the title can be saved.
 */
export function getTaskTitleError(value: string): string | undefined {
  const result = taskTitleSchema.safeParse(value);

  return result.success
    ? undefined
    : getErrorMessage(result.error.issues[0]?.message);
}
