import { describe, expect, it } from "vitest";
import { getTitleError } from "./get-title-error";

describe("getTitleError", () => {
  it("accepts a normal title", () => {
    expect(getTitleError("Kickoff")).toBeUndefined();
    expect(getTitleError("x".repeat(200))).toBeUndefined();
  });

  it("flags a blank title, spaces included", () => {
    expect(getTitleError("")).toBe("Title can't be empty");
    expect(getTitleError("   ")).toBe("Title can't be empty");
  });

  it("flags a title over the contract's length", () => {
    expect(getTitleError("x".repeat(201))).toBe(
      "Title can be up to 200 characters",
    );
  });
});
