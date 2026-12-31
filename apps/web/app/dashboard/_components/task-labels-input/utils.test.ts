import { describe, expect, it } from "vitest";
import { splitLabels } from "./utils";

describe("splitLabels", () => {
  it("keeps the text after the last comma as the unfinished rest", () => {
    expect(splitLabels("bug, ui , de")).toEqual({
      done: ["bug", "ui"],
      rest: " de",
    });
  });

  it("drops empty labels", () => {
    expect(splitLabels(",, ,")).toEqual({ done: [], rest: "" });
  });

  it("leaves text with no comma unfinished", () => {
    expect(splitLabels("bug")).toEqual({ done: [], rest: "bug" });
  });
});
