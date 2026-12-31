import { describe, expect, it } from "vitest";
import {
  MAX_CONTENT_DEPTH,
  MAX_CONTENT_LENGTH,
  MAX_TITLE_LENGTH,
  PAGE_ERRORS,
} from "./constants.ts";
import { pageTitleInputSchema, updatePageInputSchema } from "./schemas.ts";

const ID = crypto.randomUUID();

function parseContent(content: unknown) {
  return updatePageInputSchema.safeParse({ id: ID, content });
}

/** `[[[...[]...]]]`, `depth` lists deep, built without recursion. */
function nest(depth: number): unknown[] {
  let value: unknown[] = [];
  for (let level = 1; level < depth; level++) value = [value];
  return value;
}

function expectInvalid(content: unknown) {
  const result = parseContent(content);

  expect(result.success).toBe(false);
  expect(result.error?.issues.map((issue) => issue.message)).toEqual([
    PAGE_ERRORS.contentInvalid,
  ]);
}

describe("page content", () => {
  it("accepts BlockNote-like blocks, emoji and an empty list", () => {
    expect(parseContent([]).success).toBe(true);
    expect(
      parseContent([
        {
          type: "paragraph",
          content: [{ type: "text", text: "Hola 👋 ñ", styles: {} }],
          children: [{ type: "paragraph", children: [] }],
        },
      ]).success,
    ).toBe(true);
  });

  it("rejects anything but a list", () => {
    expectInvalid({});
    expectInvalid("text");
    expectInvalid(null);
  });

  it("accepts nesting up to the cap and rejects one level past it", () => {
    expect(parseContent(nest(MAX_CONTENT_DEPTH)).success).toBe(true);
    expectInvalid(nest(MAX_CONTENT_DEPTH + 1));
  });

  it("rejects absurdly deep nesting without overflowing the stack", () => {
    expectInvalid(nest(1_000_000));
    // Objects nest too.
    let deep: unknown = {};
    for (let level = 0; level < 1_000_000; level++) deep = { child: deep };
    expectInvalid([deep]);
  });

  it("rejects NUL characters in values and keys", () => {
    expectInvalid(["a\u0000b"]);
    expectInvalid([{ text: "a\u0000b" }]);
    expectInvalid([{ "a\u0000b": 1 }]);
  });

  it("rejects lone surrogates in values and keys", () => {
    expectInvalid(["a\uD83Db"]);
    expectInvalid(["a\uDE00b"]);
    expectInvalid(["\uD83D"]);
    expectInvalid([{ "\uDE00": 1 }]);
  });

  it("rejects content over the size cap", () => {
    expect(parseContent(["x".repeat(MAX_CONTENT_LENGTH - 4)]).success).toBe(
      true,
    );
    expectInvalid(["x".repeat(MAX_CONTENT_LENGTH - 3)]);
  });
});

describe("page title", () => {
  it("trims the title and refuses a blank or too long one", () => {
    expect(pageTitleInputSchema.parse({ title: "  Plan " })).toEqual({
      title: "Plan",
    });
    for (const title of ["", "   ", "x".repeat(MAX_TITLE_LENGTH + 1)]) {
      const result = pageTitleInputSchema.safeParse({ title });

      expect(result.error?.issues.map((issue) => issue.message)).toEqual([
        PAGE_ERRORS.titleInvalid,
      ]);
    }
  });
});

describe("page title and icon", () => {
  it("reject NUL, which Postgres can't store", () => {
    for (const field of ["title", "icon"]) {
      const result = updatePageInputSchema.safeParse({
        id: ID,
        [field]: "a\u0000b",
      });

      expect(result.success).toBe(false);
    }
    expect(
      updatePageInputSchema.safeParse({ id: ID, title: "Hola 👋" }).success,
    ).toBe(true);
  });
});
