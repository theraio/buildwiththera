import {
  CLIENT_ERRORS,
  createClientInputSchema,
} from "@thera/contracts/clients";
import { describe, expect, it } from "vitest";
import { getErrorMessage, getFieldMessages } from "./get-error-message";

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

describe("getFieldMessages", () => {
  it("maps each failing field to a readable message", () => {
    const result = createClientInputSchema.safeParse({
      name: " ",
      contactEmail: "nope",
    });

    expect(result.success).toBe(false);
    expect(getFieldMessages(result.error!)).toEqual({
      name: "Enter a name of up to 100 characters.",
      contactEmail: "Enter a valid email address.",
    });
  });
});
