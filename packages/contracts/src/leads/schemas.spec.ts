import { describe, expect, it } from "vitest";
import { LEAD_ERRORS, MAX_SOURCES } from "./constants.ts";
import {
  convertLeadInputSchema,
  instagramHandleSchema,
  leadIncomeSchema,
  leadSourceSchema,
  updateLeadInputSchema,
  upsertLeadInputSchema,
} from "./schemas.ts";

const ID = crypto.randomUUID();

const INCOME = {
  min: 1000,
  max: 5000,
  currency: "USD",
  period: "monthly",
  reasoning: "Two locations, steady posts.",
};

function messages(result: { error?: { issues: { message: string }[] } }) {
  return result.error?.issues.map((issue) => issue.message);
}

describe("instagram handle", () => {
  it("is trimmed, lowercased and loses its leading @", () => {
    expect(instagramHandleSchema.parse("@Acme.Shop ")).toBe("acme.shop");
    expect(instagramHandleSchema.parse("acme_1")).toBe("acme_1");
  });

  it("refuses spaces, other characters and more than 30 characters", () => {
    for (const handle of [
      "acme shop",
      "@",
      "",
      "a".repeat(31),
      "@@acme",
      "a/b",
    ]) {
      expect(messages(instagramHandleSchema.safeParse(handle))).toEqual([
        LEAD_ERRORS.handleInvalid,
      ]);
    }
    expect(instagramHandleSchema.safeParse("a".repeat(30)).success).toBe(true);
    expect(messages(instagramHandleSchema.safeParse(42))).toEqual([
      LEAD_ERRORS.handleInvalid,
    ]);
  });
});

describe("lead income", () => {
  it("uppercases the currency", () => {
    expect(
      leadIncomeSchema.parse({ ...INCOME, currency: "usd" }).currency,
    ).toBe("USD");
  });

  it("refuses min above max, a bad currency, a bad period and negative or fractional amounts", () => {
    for (const patch of [
      { min: 6000 },
      { currency: "US" },
      { currency: "USDX" },
      { period: "daily" },
      { min: -1 },
      { max: 10.5 },
    ]) {
      expect(
        messages(leadIncomeSchema.safeParse({ ...INCOME, ...patch })),
      ).toEqual([LEAD_ERRORS.incomeInvalid]);
    }
    expect(leadIncomeSchema.safeParse({ ...INCOME, min: 5000 }).success).toBe(
      true,
    );
  });

  it("refuses reasoning over 280 characters", () => {
    expect(
      leadIncomeSchema.safeParse({ ...INCOME, reasoning: "a".repeat(281) })
        .success,
    ).toBe(false);
  });
});

describe("lead source", () => {
  it("accepts http and https urls", () => {
    for (const url of ["http://example.com/a", "https://example.com/a?b=1"]) {
      expect(leadSourceSchema.safeParse({ label: "Site", url }).success).toBe(
        true,
      );
    }
  });

  it("refuses other protocols", () => {
    for (const url of [
      "javascript:alert(1)",
      "ftp://example.com/a",
      "data:text/html,x",
    ]) {
      expect(
        messages(leadSourceSchema.safeParse({ label: "Site", url })),
      ).toEqual([LEAD_ERRORS.sourcesInvalid]);
    }
  });
});

describe("upsert input", () => {
  const base = { instagramHandle: "@Acme.Shop", name: " Acme " };

  it("needs only a handle and a name, and normalizes both", () => {
    expect(upsertLeadInputSchema.parse(base)).toEqual({
      instagramHandle: "acme.shop",
      name: "Acme",
    });
  });

  it("keeps null (clear) apart from omitted (keep)", () => {
    const parsed = upsertLeadInputSchema.parse({
      ...base,
      sells: null,
      income: null,
    });

    expect(parsed).toHaveProperty("sells", null);
    expect(parsed).toHaveProperty("income", null);
    expect(parsed).not.toHaveProperty("location");
  });

  it("refuses NUL in text, a long name and too many sources", () => {
    expect(
      messages(upsertLeadInputSchema.safeParse({ ...base, sells: "a\u0000b" })),
    ).toEqual([LEAD_ERRORS.textInvalid]);
    expect(
      messages(
        upsertLeadInputSchema.safeParse({ ...base, name: "a".repeat(101) }),
      ),
    ).toEqual([LEAD_ERRORS.nameInvalid]);
    const sources = Array.from({ length: MAX_SOURCES + 1 }, (_, index) => ({
      label: "Site",
      url: `https://example.com/${index}`,
    }));
    expect(
      messages(upsertLeadInputSchema.safeParse({ ...base, sources })),
    ).toEqual([LEAD_ERRORS.sourcesInvalid]);
  });
});

describe("update input", () => {
  it("takes a status and notes, each optional", () => {
    expect(updateLeadInputSchema.safeParse({ id: ID }).success).toBe(true);
    expect(
      updateLeadInputSchema.safeParse({ id: ID, status: "won", notes: "" })
        .success,
    ).toBe(true);
    expect(
      messages(updateLeadInputSchema.safeParse({ id: ID, status: "maybe" })),
    ).toEqual([LEAD_ERRORS.statusInvalid]);
    expect(
      messages(
        updateLeadInputSchema.safeParse({ id: ID, notes: "a".repeat(10_001) }),
      ),
    ).toEqual([LEAD_ERRORS.notesInvalid]);
  });
});

describe("convert input", () => {
  it("reuses the client's name and contact email rules", () => {
    const parsed = convertLeadInputSchema.parse({
      id: ID,
      name: " Acme ",
      contactEmail: "Owner@Acme.COM",
    });

    expect(parsed).toEqual({
      id: ID,
      name: "Acme",
      contactEmail: "owner@acme.com",
    });
    expect(
      convertLeadInputSchema.safeParse({ id: ID, name: "", contactEmail: "x" })
        .success,
    ).toBe(false);
  });
});
