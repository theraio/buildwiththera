import { describe, expect, it } from "vitest";
import { getInitials } from "./get-initials";

describe("getInitials", () => {
  it("takes the first letters of the first two words", () => {
    expect(getInitials("acme corp inc")).toBe("AC");
  });

  it("handles a single word and blank names", () => {
    expect(getInitials("Thera")).toBe("T");
    expect(getInitials("   ")).toBe("?");
  });
});
