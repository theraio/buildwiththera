import { describe, expect, it } from "vitest";
import { CLIENT_ERRORS } from "./constants.ts";
import { getClientInputSchema, updateClientInputSchema } from "./schemas.ts";

const ID = crypto.randomUUID();

describe("client slug", () => {
  it("refuses the dashboard's own route segments", () => {
    for (const slug of ["tasks", "new", "leads"]) {
      const update = updateClientInputSchema.safeParse({ id: ID, slug });
      const get = getClientInputSchema.safeParse({ slug });

      expect(update.error?.issues.map((issue) => issue.message)).toEqual([
        CLIENT_ERRORS.slugReserved,
      ]);
      expect(get.success).toBe(false);
    }
  });

  it("accepts a slug that only starts with a reserved word", () => {
    expect(
      updateClientInputSchema.safeParse({ id: ID, slug: "tasks-2" }).success,
    ).toBe(true);
    expect(
      updateClientInputSchema.safeParse({ id: ID, slug: "leads-2" }).success,
    ).toBe(true);
  });
});
