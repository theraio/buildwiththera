import { describe, expect, it } from "vitest";
import { formatIncome } from "./format-income";

const INCOME = {
  min: 1000,
  max: 5000,
  currency: "USD",
  reasoning: "Steady orders",
};

describe("formatIncome", () => {
  it("shows the range, currency and period", () => {
    expect(formatIncome({ ...INCOME, period: "monthly" })).toBe(
      "1,000–5,000 USD / month",
    );
    expect(formatIncome({ ...INCOME, period: "weekly" })).toBe(
      "1,000–5,000 USD / week",
    );
    expect(formatIncome({ ...INCOME, period: "yearly" })).toBe(
      "1,000–5,000 USD / year",
    );
    expect(formatIncome({ ...INCOME, period: "one_time" })).toBe(
      "1,000–5,000 USD one-time",
    );
  });

  it("shows a dash without an estimate", () => {
    expect(formatIncome(null)).toBe("—");
  });
});
