import { TRPCError } from "@trpc/server";
import { DrizzleQueryError } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { getFieldErrors, getLoggableError } from "./utils.ts";

describe("getFieldErrors", () => {
  it("groups messages by dot-separated field path", () => {
    const result = z
      .object({ user: z.object({ email: z.string("a.invalid") }) })
      .safeParse({ user: {} });

    expect(getFieldErrors(result.error!)).toEqual({
      "user.email": ["a.invalid"],
    });
  });
});

describe("getLoggableError", () => {
  it("keeps a failed query's SQL and reason, but none of its parameters", () => {
    const failed = new DrizzleQueryError(
      'insert into "users"."user" ("email") values ($1)',
      ["ana@example.com"],
      new Error('duplicate key value violates unique constraint "u"'),
    );
    const error = new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      cause: failed,
    });

    const logged = String(getLoggableError(error));

    expect(logged).not.toContain("ana@example.com");
    expect(logged).toBe(
      'Failed query: insert into "users"."user" ("email") values ($1) (duplicate key value violates unique constraint "u")',
    );
  });

  it("logs any other error as is", () => {
    const error = new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    expect(getLoggableError(error)).toBe(error);
  });
});
