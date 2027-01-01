import { describe, expect, it } from "vitest";
import { getTaskView } from "./get-task-view";

describe("getTaskView", () => {
  it("reads a known view and falls back to the board", () => {
    expect(getTaskView("list")).toBe("list");
    expect(getTaskView("board")).toBe("board");
    expect(getTaskView(undefined)).toBe("board");
    expect(getTaskView("grid")).toBe("board");
    expect(getTaskView(["list"])).toBe("board");
  });
});
