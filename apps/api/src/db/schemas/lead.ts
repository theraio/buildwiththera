import { check, integer, jsonb, text, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { auditColumns } from "../columns.ts";
import { appSchema, client } from "./client.ts";

// Same values as `LEAD_STATUSES` and `LEAD_INCOME_PERIODS` in @thera/contracts (not imported, see
// `clientStatus`). The order is the pipeline's.
export const leadStatus = appSchema.enum("lead_status", [
  "new",
  "contacted",
  "replied",
  "meeting",
  "proposal",
  "won",
  "lost",
]);

export const leadIncomePeriod = appSchema.enum("lead_income_period", [
  "one_time",
  "weekly",
  "monthly",
  "yearly",
]);

// An Instagram business researched by Claude (through the MCP connector), before it is a client.
export const lead = appSchema.table(
  "lead",
  {
    ...auditColumns,
    name: text("name").notNull(),
    // Normalized: trimmed, no leading "@", lowercase.
    instagramHandle: text("instagram_handle").notNull().unique(),
    sells: text("sells"),
    audience: text("audience"),
    audienceSource: text("audience_source"),
    location: text("location"),
    howWeHelp: text("how_we_help"),
    businessProblem: text("business_problem"),
    contactApproach: text("contact_approach"),
    contactTiming: text("contact_timing"),
    whatToBuild: text("what_to_build"),
    // The income estimate: all five columns are set together, or all are null.
    incomeMin: integer("income_min"),
    incomeMax: integer("income_max"),
    // ISO 4217.
    incomeCurrency: text("income_currency"),
    incomePeriod: leadIncomePeriod("income_period"),
    incomeReasoning: text("income_reasoning"),
    sources: jsonb("sources")
      .$type<{ label: string; url: string }[]>()
      .notNull()
      .default([]),
    status: leadStatus("status").notNull().default("new"),
    notes: text("notes").notNull().default(""),
    // The workspace the lead became. Deleting it makes the lead convertible again.
    clientId: uuid("client_id")
      .unique()
      .references(() => client.id, { onDelete: "set null" }),
  },
  (table) => [
    check(
      "lead_income_all_or_none",
      sql`num_nonnulls(${table.incomeMin}, ${table.incomeMax}, ${table.incomeCurrency}, ${table.incomePeriod}, ${table.incomeReasoning}) in (0, 5)`,
    ),
  ],
);
