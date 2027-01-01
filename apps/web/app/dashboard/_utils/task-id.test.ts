import { describe, expect, it } from "vitest";
import { getTaskShortId } from "./task-id";

describe("getTaskShortId", () => {
  it("keeps the first 8 characters of the UUID after a #", () => {
    expect(getTaskShortId("7fb5d935-0d0a-4321-9f26-d8f1f955fb3e")).toBe(
      "#7fb5d935",
    );
  });
});
