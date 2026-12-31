import { describe, expect, it } from "vitest";
import { joinPath } from "./utils.ts";

describe("joinPath", () => {
  it("joins a path and a wildcard", () => {
    expect(joinPath("/trpc", "*")).toBe("/trpc/*");
  });

  it("keeps a URL's origin and drops doubled slashes", () => {
    expect(joinPath("http://api:3001/", "/trpc", "/health.ping/")).toBe(
      "http://api:3001/trpc/health.ping",
    );
  });

  it("skips empty segments", () => {
    expect(joinPath("http://api:3001/trpc", "", "/")).toBe(
      "http://api:3001/trpc",
    );
  });

  it("returns a root-relative path for a root base", () => {
    expect(joinPath("/", "health")).toBe("/health");
  });
});
