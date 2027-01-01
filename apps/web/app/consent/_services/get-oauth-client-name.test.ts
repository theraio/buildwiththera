import { beforeEach, describe, expect, it, vi } from "vitest";
import { getOAuthClientName } from "./get-oauth-client-name";

vi.mock("next/headers", () => ({
  cookies: async () => ({ toString: () => "thera.session_token=t" }),
}));

const fetchMock = vi.fn();

describe("getOAuthClientName", () => {
  beforeEach(() => {
    vi.stubEnv("API_URL", "http://api:3001");
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  it("reads the registered name with the owner's cookie", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ client_name: "Claude" }, { status: 200 }),
    );

    expect(await getOAuthClientName("abc")).toBe("Claude");
    expect(fetchMock.mock.calls[0]?.[0]).toMatch(
      /\/oauth2\/public-client\?client_id=abc$/,
    );
    expect(fetchMock.mock.calls[0]?.[1].headers).toEqual({
      cookie: "thera.session_token=t",
    });
  });

  it("falls back to a generic name when the client can't be read", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 404 }));

    expect(await getOAuthClientName("abc")).toBe("An application");
  });
});
