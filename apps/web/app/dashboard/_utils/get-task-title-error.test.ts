import { describe, expect, it } from "vitest";
import { getTaskTitleError } from "./get-task-title-error";

describe("getTaskTitleError", () => {
  it("accepts a title with text, up to 200 characters", () => {
    expect(getTaskTitleError(" Ship it ")).toBeUndefined();
    expect(getTaskTitleError("a".repeat(200))).toBeUndefined();
  });

  it("explains a blank or too long title", () => {
    const message = "Enter a title of up to 200 characters.";

    expect(getTaskTitleError("   ")).toBe(message);
    expect(getTaskTitleError("a".repeat(201))).toBe(message);
  });
});
