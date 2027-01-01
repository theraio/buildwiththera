import { generateKeyPairSync } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createGitHub } from "./github-app.ts";

const { privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

afterEach(() => vi.unstubAllGlobals());

describe("createGitHub", () => {
  it("gives every request a timeout, the one that mints the installation token too", async () => {
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const url = String(input instanceof Request ? input.url : input);
      return url.endsWith("/access_tokens")
        ? jsonResponse({
            token: "ghs_test",
            expires_at: new Date(Date.now() + 3_600_000).toISOString(),
            permissions: {},
            repository_selection: "all",
          })
        : jsonResponse({ pushed_at: null });
    });
    vi.stubGlobal("fetch", fetchMock);

    const github = createGitHub({ appId: "1", privateKey });
    await github.request(5, "GET /repos/{owner}/{repo}", {
      owner: "acme",
      repo: "web",
    });

    const urls = fetchMock.mock.calls.map(([input]) => String(input));
    expect(
      urls.some((url) => url.endsWith("/app/installations/5/access_tokens")),
    ).toBe(true);
    expect(urls.some((url) => url.endsWith("/repos/acme/web"))).toBe(true);
    for (const [, init] of fetchMock.mock.calls as unknown as [
      unknown,
      RequestInit,
    ][]) {
      expect(init.signal).toBeInstanceOf(AbortSignal);
    }
  });

  it("times the App's own requests out as well", async () => {
    const fetchMock = vi.fn(async () => jsonResponse([]));
    vi.stubGlobal("fetch", fetchMock);

    const github = createGitHub({ appId: "1", privateKey });
    await github.request(null, "GET /app/installations");

    const [[, init]] = fetchMock.mock.calls as unknown as [
      [unknown, RequestInit],
    ];
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });
});
