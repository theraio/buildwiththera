import { describe, expect, it } from "vitest";
import { getPortalPagePath, getPortalPath } from "./get-portal-path";

describe("portal paths", () => {
  it("builds the portal and page URLs", () => {
    expect(getPortalPath("acme")).toBe("/c/acme");
    expect(getPortalPagePath("acme", "p1")).toBe("/c/acme/p/p1");
  });

  it("encodes each segment, so a value can't add or change path segments", () => {
    expect(getPortalPath("a/b?c#d")).toBe("/c/a%2Fb%3Fc%23d");
    expect(getPortalPagePath("acme", "../x")).toBe("/c/acme/p/..%2Fx");
  });
});
