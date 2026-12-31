import { CLIENT_ERRORS } from "@thera/contracts/clients";
import { describe, expect, it } from "vitest";
import { getErrorMessage } from "./get-error-message";

describe("getErrorMessage", () => {
  it("translates a contract key", () => {
    expect(getErrorMessage(CLIENT_ERRORS.slugTaken)).toBe(
      "That URL is already used by another client.",
    );
  });

  it("falls back to the generic message for an unknown key", () => {
    expect(getErrorMessage("nope")).toBe("Something went wrong. Try again.");
    expect(getErrorMessage(undefined)).toBe("Something went wrong. Try again.");
  });
});
