import { describe, expect, it } from "vitest";
import { makeLead } from "../_mocks/leads";
import { getVisibleLeads } from "./get-visible-leads";

function income(min: number, max: number) {
  return {
    min,
    max,
    currency: "USD",
    period: "monthly" as const,
    reasoning: "",
  };
}

const LEADS = [
  makeLead({ id: "none", status: "new" }),
  makeLead({ id: "big", status: "won", income: income(1000, 9000) }),
  makeLead({ id: "lost", status: "lost", income: income(1, 2) }),
  makeLead({ id: "small", status: "new", income: income(100, 500) }),
  makeLead({ id: "tie", status: "new", income: income(50, 500) }),
];

function ids(leads: { id: string }[]) {
  return leads.map((lead) => lead.id);
}

describe("getVisibleLeads", () => {
  it("hides lost leads by default", () => {
    expect(ids(getVisibleLeads(LEADS, "open", null))).toEqual([
      "none",
      "big",
      "small",
      "tie",
    ]);
  });

  it("shows every lead for all", () => {
    expect(getVisibleLeads(LEADS, "all", null)).toHaveLength(5);
  });

  it("shows only the picked status", () => {
    expect(ids(getVisibleLeads(LEADS, "lost", null))).toEqual(["lost"]);
    expect(ids(getVisibleLeads(LEADS, "new", null))).toEqual([
      "none",
      "small",
      "tie",
    ]);
  });

  it("sorts by max then min, leads without income last ascending", () => {
    expect(ids(getVisibleLeads(LEADS, "open", "asc"))).toEqual([
      "tie",
      "small",
      "big",
      "none",
    ]);
  });

  it("sorts descending with leads without income still last", () => {
    expect(ids(getVisibleLeads(LEADS, "open", "desc"))).toEqual([
      "big",
      "small",
      "tie",
      "none",
    ]);
  });

  it("sorts by number only, whatever the currency", () => {
    const leads = [
      makeLead({
        id: "eur",
        income: { ...income(1, 10), currency: "EUR" },
      }),
      makeLead({ id: "usd", income: income(1, 5) }),
    ];

    expect(ids(getVisibleLeads(leads, "all", "asc"))).toEqual(["usd", "eur"]);
  });

  it("leaves the given array untouched", () => {
    const before = ids(LEADS);
    getVisibleLeads(LEADS, "all", "desc");

    expect(ids(LEADS)).toEqual(before);
  });
});
