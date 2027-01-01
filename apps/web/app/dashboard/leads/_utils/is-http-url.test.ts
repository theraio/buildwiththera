import { describe, expect, it } from "vitest";
import { isHttpUrl } from "./is-http-url";

describe("isHttpUrl", () => {
  it("accepts http and https URLs", () => {
    expect(isHttpUrl("https://acme.test/about")).toBe(true);
    expect(isHttpUrl("http://acme.test")).toBe(true);
  });

  it("refuses other protocols and text that is not a URL", () => {
    expect(isHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isHttpUrl("ftp://acme.test")).toBe(false);
    expect(isHttpUrl("acme.test")).toBe(false);
    expect(isHttpUrl("")).toBe(false);
  });
});
