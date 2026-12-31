import { describe, expect, it } from "vitest";
import { getPortalPagePath, getPortalPath } from "./get-portal-path";

describe("portal paths", () => {
  it("builds the portal and page URLs", () => {
    expect(getPortalPath("acme")).toBe("/c/acme");
    expect(getPortalPagePath("acme", "p1")).toBe("/c/acme/p/p1");
  });
});
