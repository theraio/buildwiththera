import { describe, expect, it } from "vitest";
import { buildAnalysisContent, type AnalysisLead } from "./analysis.ts";

const EMPTY: AnalysisLead = {
  sells: null,
  audience: null,
  audienceSource: null,
  location: null,
  howWeHelp: null,
  businessProblem: null,
  contactApproach: null,
  contactTiming: null,
  whatToBuild: null,
  income: null,
  sources: [],
};

function headings(content: unknown[]) {
  return (content as { type: string; content: { text: string }[] }[])
    .filter((block) => block.type === "heading")
    .map((block) => block.content[0].text);
}

describe("buildAnalysisContent", () => {
  it("is only the title when the lead has nothing filled in", () => {
    expect(headings(buildAnalysisContent(EMPTY))).toEqual(["Analysis"]);
    expect(buildAnalysisContent({ ...EMPTY, sells: "  " })).toHaveLength(1);
  });

  it("writes every section in order, with the income and the sources as links", () => {
    const lead: AnalysisLead = {
      sells: "Shoes",
      audience: "Runners",
      audienceSource: "Followers",
      location: "Lima",
      howWeHelp: "A shop",
      businessProblem: "No online sales",
      contactApproach: "DM",
      contactTiming: "Monday",
      whatToBuild: "Storefront",
      income: {
        min: 1000,
        max: 5000,
        currency: "USD",
        period: "monthly",
        reasoning: "Two shops",
      },
      sources: [{ label: "IG", url: "https://instagram.com/acme" }],
    };

    const content = buildAnalysisContent(lead);

    expect(headings(content)).toEqual([
      "Analysis",
      "Business",
      "How we can help",
      "What it solves",
      "First contact",
      "What to build",
      "Income estimate",
      "Sources",
    ]);
    expect(content).toContainEqual({
      type: "paragraph",
      props: {},
      content: [{ type: "text", text: "1,000–5,000 USD / month", styles: {} }],
      children: [],
    });
    expect(content.at(-1)).toEqual({
      type: "bulletListItem",
      props: {},
      content: [
        {
          type: "link",
          href: "https://instagram.com/acme",
          content: [{ type: "text", text: "IG", styles: {} }],
        },
      ],
      children: [],
    });
    expect(buildAnalysisContent(lead)).toEqual(content);
  });

  it("reads a one-time income without a period slash", () => {
    const content = buildAnalysisContent({
      ...EMPTY,
      income: {
        min: 2000,
        max: 2000,
        currency: "EUR",
        period: "one_time",
        reasoning: "A launch",
      },
    });

    expect(JSON.stringify(content)).toContain("2,000–2,000 EUR one-time");
  });

  it("skips sources that aren't http(s) links, and the heading when none is left", () => {
    const content = buildAnalysisContent({
      ...EMPTY,
      sources: [
        { label: "XSS", url: "javascript:alert(1)" },
        { label: "Data", url: "data:text/html,hi" },
        { label: "Broken", url: "not a url" },
      ],
    });
    expect(headings(content)).toEqual(["Analysis"]);

    const mixed = JSON.stringify(
      buildAnalysisContent({
        ...EMPTY,
        sources: [
          { label: "XSS", url: "javascript:alert(1)" },
          { label: "OK", url: "http://ok.test" },
        ],
      }),
    );
    expect(mixed).toContain("http://ok.test");
    expect(mixed).not.toContain("javascript:");
  });
});
