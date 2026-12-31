import { describe, expect, it } from "vitest";
import { splitChips } from "./utils";

describe("splitChips", () => {
  it("keeps the text after the last comma as the unfinished rest", () => {
    expect(splitChips("bug, ui , de")).toEqual({
      done: ["bug", "ui"],
      rest: " de",
    });
  });

  it("drops empty chips", () => {
    expect(splitChips(",, ,")).toEqual({ done: [], rest: "" });
  });

  it("leaves text with no comma unfinished", () => {
    expect(splitChips("bug")).toEqual({ done: [], rest: "bug" });
  });
});
