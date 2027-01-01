import { describe, expect, it } from "vitest";
import { getOAuthQuery, toSearchString } from "./oauth-query";

const SIGNED =
  "client_id=abc&scope=openid+profile&exp=9&sig=xyz&ba_param=client_id&ba_param=exp&ba_param=scope&ba_param=ba_param";

describe("getOAuthQuery", () => {
  it("keeps the signature and the parameters it covers", () => {
    expect(getOAuthQuery(`?${SIGNED}&error=x`)).toBe(SIGNED);
  });

  it.each(["", "?error=x", "?client_id=abc&sig=xyz"])(
    "returns nothing without a signed query (%s)",
    (search) => {
      expect(getOAuthQuery(search)).toBeUndefined();
    },
  );
});

describe("toSearchString", () => {
  it("keeps repeated values and skips missing ones", () => {
    expect(toSearchString({ a: "1", b: ["2", "3"], c: undefined })).toBe(
      "a=1&b=2&b=3",
    );
  });
});
