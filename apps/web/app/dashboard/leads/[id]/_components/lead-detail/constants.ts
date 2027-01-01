import type { LeadSectionField } from "./types";

export const INSTAGRAM_URL = "https://www.instagram.com";

/** The text sections, in reading order. */
export const LEAD_SECTIONS: { title: string; field: LeadSectionField }[] = [
  { title: "Sells", field: "sells" },
  { title: "Audience", field: "audience" },
  { title: "Audience source", field: "audienceSource" },
  { title: "Location", field: "location" },
  { title: "How we can help", field: "howWeHelp" },
  { title: "What it solves", field: "businessProblem" },
  { title: "Contact approach", field: "contactApproach" },
  { title: "Contact timing", field: "contactTiming" },
  { title: "What to build", field: "whatToBuild" },
];
