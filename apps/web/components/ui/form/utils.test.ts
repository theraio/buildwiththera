import { describe, expect, it } from "vitest";
import { getFieldErrorMessage } from "./utils";

describe("getFieldErrorMessage", () => {
  it("reads the message of a field's error", () => {
    expect(getFieldErrorMessage({ type: "custom", message: "bad" })).toBe(
      "bad",
    );
  });

  it("reads the first message of a list field's item errors", () => {
    expect(
      getFieldErrorMessage([
        undefined,
        { message: "second" },
        { message: "x" },
      ]),
    ).toBe("second");
  });

  it("finds nothing without an error", () => {
    expect(getFieldErrorMessage(undefined)).toBeUndefined();
    expect(getFieldErrorMessage([undefined])).toBeUndefined();
  });
});
