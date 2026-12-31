import { describe, expect, it } from "vitest";
import { formatMergeTime } from "./format-merge-time";

describe("formatMergeTime", () => {
  it("shows hours up to two days and days after, spelled out for screen readers", () => {
    expect(formatMergeTime(0.4)).toEqual({
      text: "<1 h",
      label: "Less than 1 hour",
    });
    expect(formatMergeTime(6.5)).toEqual({ text: "6.5 h", label: "6.5 hours" });
    expect(formatMergeTime(1)).toEqual({ text: "1 h", label: "1 hour" });
    expect(formatMergeTime(24)).toEqual({ text: "24 h", label: "24 hours" });
    expect(formatMergeTime(48)).toEqual({ text: "2 d", label: "2 days" });
    expect(formatMergeTime(77)).toEqual({ text: "3.2 d", label: "3.2 days" });
  });

  it("shows a dash read as None when nothing was merged", () => {
    expect(formatMergeTime(null)).toEqual({ text: "—", label: "None" });
  });
});
