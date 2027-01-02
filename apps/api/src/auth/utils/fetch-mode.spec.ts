import { FORWARDED_FETCH_MODE_HEADER } from "@thera/contracts/routes";
import { describe, expect, it } from "vitest";
import { withClientFetchMode } from "./fetch-mode.ts";

describe("withClientFetchMode", () => {
  it("restores the browser's mode the proxy forwarded", async () => {
    const request = withClientFetchMode(
      new Request("http://api/api/auth/oauth2/authorize", {
        method: "POST",
        headers: {
          "sec-fetch-mode": "cors",
          [FORWARDED_FETCH_MODE_HEADER]: "navigate",
        },
        body: "a=1",
      }),
    );

    expect(request.headers.get("sec-fetch-mode")).toBe("navigate");
    expect(request.headers.has(FORWARDED_FETCH_MODE_HEADER)).toBe(false);
    expect(await request.text()).toBe("a=1");
  });

  it("leaves a request without the forwarded header as it is", () => {
    const original = new Request("http://api/api/auth/session", {
      headers: { "sec-fetch-mode": "cors" },
    });

    expect(withClientFetchMode(original)).toBe(original);
  });
});
