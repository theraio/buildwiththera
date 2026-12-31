import { describe, expect, it } from "vitest";
import { ACCESS_ERRORS } from "./constants.ts";
import { accessEmailSchema, addAccessInputSchema } from "./schemas.ts";

describe("access contracts", () => {
  it("trims and lowercases the email", () => {
    expect(accessEmailSchema.parse("  Ana@Example.COM ")).toBe(
      "ana@example.com",
    );
  });

  it("rejects what isn't an email with the contract key", () => {
    const result = addAccessInputSchema.safeParse({
      clientId: crypto.randomUUID(),
      email: "nope",
    });

    expect(result.error?.issues[0]?.message).toBe(ACCESS_ERRORS.emailInvalid);
  });
});
