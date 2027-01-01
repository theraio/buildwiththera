import type { Lead } from "@thera/contracts/leads";
import {
  ANALYSIS_HEADINGS,
  ANALYSIS_LABELS,
  INCOME_PERIOD_SUFFIX,
} from "./constants.ts";

/** What the Analysis page is built from. */
export type AnalysisLead = Pick<
  Lead,
  | "sells"
  | "audience"
  | "audienceSource"
  | "location"
  | "howWeHelp"
  | "businessProblem"
  | "contactApproach"
  | "contactTiming"
  | "whatToBuild"
  | "income"
  | "sources"
>;

type Inline = { type: string; [key: string]: unknown };

// BlockNote's block format, as in `clients/templates/*.json`.
function block(
  type: string,
  content: Inline[],
  props: Record<string, unknown> = {},
) {
  return { type, props, content, children: [] };
}

const text = (value: string, bold = false): Inline => ({
  type: "text",
  text: value,
  styles: bold ? { bold: true } : {},
});

const heading = (level: number, value: string) =>
  block("heading", [text(value)], { level });

const paragraph = (value: string) => block("paragraph", [text(value)]);

/** A section of paragraphs: labeled fields or plain text. Empty (null or blank) ones are skipped, and so is the heading if none is left. */
function section(
  title: string,
  fields: [label: string | null, value: string | null][],
) {
  const filled = fields.filter(
    (field): field is [string | null, string] => !!field[1]?.trim(),
  );
  if (filled.length === 0) return [];
  return [
    heading(2, title),
    ...filled.map(([label, value]) =>
      label === null
        ? paragraph(value)
        : block("paragraph", [text(`${label}: `, true), text(value)]),
    ),
  ];
}

/** Sources come from an untrusted writer, so only http(s) links reach the page. */
function isWebUrl(url: string): boolean {
  try {
    const { protocol } = new URL(url);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

const amount = new Intl.NumberFormat("en-US");

/**
 * Builds the content of a converted lead's Analysis page.
 *
 * @returns BlockNote blocks: an h1, then a section per filled-in group of fields, in a fixed order.
 */
export function buildAnalysisContent(lead: AnalysisLead): unknown[] {
  const { income } = lead;
  const sources = lead.sources.filter(({ url }) => isWebUrl(url));
  const incomeText = income
    ? `${amount.format(income.min)}–${amount.format(income.max)} ${income.currency} ${INCOME_PERIOD_SUFFIX[income.period]}`
    : null;

  return [
    heading(1, ANALYSIS_HEADINGS.title),
    ...section(ANALYSIS_HEADINGS.business, [
      [ANALYSIS_LABELS.sells, lead.sells],
      [ANALYSIS_LABELS.audience, lead.audience],
      [ANALYSIS_LABELS.audienceSource, lead.audienceSource],
      [ANALYSIS_LABELS.location, lead.location],
    ]),
    ...section(ANALYSIS_HEADINGS.howWeHelp, [[null, lead.howWeHelp]]),
    ...section(ANALYSIS_HEADINGS.businessProblem, [
      [null, lead.businessProblem],
    ]),
    ...section(ANALYSIS_HEADINGS.firstContact, [
      [ANALYSIS_LABELS.contactApproach, lead.contactApproach],
      [ANALYSIS_LABELS.contactTiming, lead.contactTiming],
    ]),
    ...section(ANALYSIS_HEADINGS.whatToBuild, [[null, lead.whatToBuild]]),
    ...section(ANALYSIS_HEADINGS.income, [
      [null, incomeText],
      [null, income?.reasoning ?? null],
    ]),
    ...(sources.length > 0
      ? [
          heading(2, ANALYSIS_HEADINGS.sources),
          ...sources.map(({ label, url }) =>
            block("bulletListItem", [
              { type: "link", href: url, content: [text(label)] },
            ]),
          ),
        ]
      : []),
  ];
}
