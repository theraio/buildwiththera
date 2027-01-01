import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  authorizationServerMetadata,
  GET,
  POST,
  protectedResourceMetadata,
} from "./route-handler";

const fetchMock = vi.fn<typeof fetch>();

describe("MCP proxy routes", () => {
  beforeEach(() => {
    vi.stubEnv("API_URL", "http://api:3001");
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue(Response.json({ ok: true }));
  });
  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("forwards POST /api/mcp to the API's /mcp with the bearer token and the body", async () => {
    const res = await POST(
      new Request("http://web.test/api/mcp", {
        method: "POST",
        headers: {
          authorization: "Bearer abc",
          "content-type": "application/json",
          "x-forwarded-for": "203.0.113.7, 198.51.100.1",
        },
        body: '{"jsonrpc":"2.0"}',
      }),
    );

    expect(res.status).toBe(200);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe("http://api:3001/mcp");
    const headers = new Headers(init!.headers);
    expect(headers.get("authorization")).toBe("Bearer abc");
    // The client IP the API rate limits on is the closest proxy's entry.
    expect(headers.get("x-forwarded-for")).toBe("198.51.100.1");
    expect(await new Response(init!.body as ReadableStream).text()).toBe(
      '{"jsonrpc":"2.0"}',
    );
  });

  it("keeps the session cookie out in both directions", async () => {
    fetchMock.mockResolvedValue(
      new Response("{}", { headers: { "set-cookie": "s=1; Path=/" } }),
    );

    const res = await POST(
      new Request("http://web.test/api/mcp", {
        method: "POST",
        headers: { authorization: "Bearer abc", cookie: "session=secret" },
        body: "{}",
      }),
    );

    const [, init] = fetchMock.mock.calls[0]!;
    expect(new Headers(init!.headers).get("cookie")).toBeNull();
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("passes the WWW-Authenticate challenge and the status of a 401 through", async () => {
    const challenge =
      'Bearer resource_metadata="https://web.test/.well-known/oauth-protected-resource/api/mcp"';
    fetchMock.mockResolvedValue(
      new Response("{}", {
        status: 401,
        headers: { "www-authenticate": challenge },
      }),
    );

    const res = await POST(
      new Request("http://web.test/api/mcp", { method: "POST", body: "{}" }),
    );

    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toBe(challenge);
  });

  it("streams the API's response instead of buffering it", async () => {
    const upstream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("event: message\n\n"));
      },
    });
    fetchMock.mockResolvedValue(
      new Response(upstream, {
        headers: { "content-type": "text/event-stream" },
      }),
    );

    const res = await POST(
      new Request("http://web.test/api/mcp", { method: "POST", body: "{}" }),
    );

    expect(res.headers.get("content-type")).toBe("text/event-stream");
    const chunk = await res.body!.getReader().read();
    expect(new TextDecoder().decode(chunk.value)).toBe("event: message\n\n");
  });

  it("forwards GET /api/mcp so the API's 405 reaches the client", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 405 }));

    const res = await GET(new Request("http://web.test/api/mcp"));

    expect(res.status).toBe(405);
    expect(String(fetchMock.mock.calls[0]![0])).toBe("http://api:3001/mcp");
  });

  it.each([
    [
      "protected resource metadata",
      protectedResourceMetadata,
      "/.well-known/oauth-protected-resource/api/mcp",
    ],
    [
      "authorization server metadata",
      authorizationServerMetadata,
      "/.well-known/oauth-authorization-server/api/auth",
    ],
  ])(
    "forwards the %s, with the path that follows the name",
    async (_name, handler, path) => {
      const res = await handler(new Request(`http://web.test${path}`));

      expect(res.status).toBe(200);
      expect(String(fetchMock.mock.calls[0]![0])).toBe(
        `http://api:3001${path}`,
      );
    },
  );

  it("forwards the bare metadata path too", async () => {
    await protectedResourceMetadata(
      new Request("http://web.test/.well-known/oauth-protected-resource"),
    );

    expect(String(fetchMock.mock.calls[0]![0])).toBe(
      "http://api:3001/.well-known/oauth-protected-resource",
    );
  });
});
