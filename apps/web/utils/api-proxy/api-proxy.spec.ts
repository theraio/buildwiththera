import { COMMON_ERRORS } from "@thera/contracts/common";
import {
  API_PATHS,
  FORWARDED_FETCH_MODE_HEADER,
  PROXY_PATHS,
} from "@thera/contracts/routes";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApiProxy } from "./api-proxy";
import { API_PROXY } from "./constants";

const GET = createApiProxy(PROXY_PATHS.trpc, API_PATHS.trpc);
const POST = GET;

const fetchMock = vi.fn<typeof fetch>();

function getForwardedRequest(): { url: string; init: RequestInit } {
  const [url, init] = fetchMock.mock.calls[0]!;
  return { url: String(url), init: init! };
}

describe("API proxy route", () => {
  beforeEach(() => {
    vi.stubEnv("API_URL", "http://api:3000");
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue(
      new Response('{"result":{}}', {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("forwards a query to the API's /trpc endpoint, keeping the batch and input params", async () => {
    await GET(
      new Request(
        "http://web.test/api/trpc/health.ping,me.get?batch=1&input=%7B%7D",
      ),
    );

    const { url, init } = getForwardedRequest();
    expect(url).toBe(
      "http://api:3000/trpc/health.ping,me.get?batch=1&input=%7B%7D",
    );
    expect(init.method).toBe("GET");
    expect(init.body).toBeUndefined();
  });

  it("passes the browser's fetch mode on, since fetch overwrites sec-fetch-mode", async () => {
    await GET(
      new Request("http://web.test/api/trpc/health.ping", {
        headers: {
          "sec-fetch-mode": "navigate",
          [FORWARDED_FETCH_MODE_HEADER]: "forged",
        },
      }),
    );

    const headers = new Headers(getForwardedRequest().init.headers);
    expect(headers.get(FORWARDED_FETCH_MODE_HEADER)).toBe("navigate");
  });

  it("forwards the request's cookies to the API", async () => {
    await GET(
      new Request("http://web.test/api/trpc/me.get", {
        headers: { cookie: "thera.session_token=abc; theme=dark" },
      }),
    );

    const headers = new Headers(getForwardedRequest().init.headers);
    expect(headers.get("cookie")).toBe("thera.session_token=abc; theme=dark");
    expect(headers.get("host")).toBeNull();
  });

  it("forwards a mutation's body", async () => {
    const body = JSON.stringify({ "0": { email: "a@b.co" } });

    await POST(
      new Request("http://web.test/api/trpc/health.ping?batch=1", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body,
      }),
    );

    const { init } = getForwardedRequest();
    expect(init.method).toBe("POST");
    expect(await new Response(init.body as ReadableStream).text()).toBe(body);
    expect(new Headers(init.headers).get("content-type")).toBe(
      "application/json",
    );
  });

  it("passes every Set-Cookie, the status, and the body back to the browser", async () => {
    const apiHeaders = new Headers({ "content-type": "application/json" });
    apiHeaders.append(
      "set-cookie",
      "thera.session_token=jwt; Path=/; HttpOnly; SameSite=Lax",
    );
    apiHeaders.append("set-cookie", "other=1; Path=/");
    fetchMock.mockResolvedValue(
      new Response('{"error":{}}', { status: 401, headers: apiHeaders }),
    );

    const res = await POST(
      new Request("http://web.test/api/trpc/health.ping", { method: "POST" }),
    );

    expect(res.status).toBe(401);
    expect(res.headers.getSetCookie()).toEqual([
      "thera.session_token=jwt; Path=/; HttpOnly; SameSite=Lax",
      "other=1; Path=/",
    ]);
    expect(res.headers.get("content-type")).toBe("application/json");
    expect(await res.text()).toBe('{"error":{}}');
  });

  it("forwards another prefix to its own API path, passing redirects through", async () => {
    fetchMock.mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: { location: "http://web.test/reset-password?token=t" },
      }),
    );
    const auth = createApiProxy(PROXY_PATHS.auth, API_PATHS.auth);

    const res = await auth(
      new Request("http://web.test/api/auth/reset-password/t?callbackURL=%2F"),
    );

    expect(getForwardedRequest().url).toBe(
      "http://api:3000/api/auth/reset-password/t?callbackURL=%2F",
    );
    expect(getForwardedRequest().init.redirect).toBe("manual");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe(
      "http://web.test/reset-password?token=t",
    );
  });

  it("rejects a body declared over the limit with 413, without calling the API", async () => {
    const res = await POST(
      new Request("http://web.test/api/trpc/health.ping", {
        method: "POST",
        headers: { "content-length": String(API_PROXY.maxBodyBytes + 1) },
        body: "{}",
      }),
    );

    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({ error: COMMON_ERRORS.payloadTooLarge });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("lets a route raise the limit, and still enforces it", async () => {
    const big = createApiProxy(
      "/api/trpc",
      "/trpc",
      API_PROXY.maxBodyBytes * 4,
    );
    const request = (size: number) =>
      new Request("http://web.test/api/trpc/page.update", {
        method: "POST",
        headers: { "content-length": String(size) },
        body: "{}",
      });

    expect((await big(request(API_PROXY.maxBodyBytes * 2))).status).toBe(200);
    expect((await big(request(API_PROXY.maxBodyBytes * 4 + 1))).status).toBe(
      413,
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("rejects a streamed body that grows past the limit with 413", async () => {
    fetchMock.mockImplementation(async (_url, init) => {
      await new Response(init!.body).arrayBuffer();
      return new Response("{}");
    });
    const chunk = new Uint8Array(API_PROXY.maxBodyBytes / 2 + 1);
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(chunk);
        controller.enqueue(chunk);
        controller.close();
      },
    });

    const res = await POST(
      new Request("http://web.test/api/trpc/health.ping", {
        method: "POST",
        body,
        duplex: "half",
      } as RequestInit),
    );

    expect(res.status).toBe(413);
  });

  it("drops client-supplied forwarding headers, keeping only the proxy's own client IP", async () => {
    await GET(
      new Request("http://web.test/api/trpc/me.get", {
        headers: {
          "x-forwarded-for": "6.6.6.6, 203.0.113.7",
          "x-forwarded-host": "evil.test",
          "x-forwarded-proto": "http",
          "x-real-ip": "6.6.6.6",
          forwarded: "for=6.6.6.6",
        },
      }),
    );

    const headers = new Headers(getForwardedRequest().init.headers);
    expect(headers.get("x-forwarded-for")).toBe("203.0.113.7");
    for (const name of [
      "x-forwarded-host",
      "x-forwarded-proto",
      "x-real-ip",
      "forwarded",
    ]) {
      expect(headers.get(name)).toBeNull();
    }
  });

  it("doesn't forward connection-level request headers such as expect", async () => {
    await POST(
      new Request("http://web.test/api/trpc/health.ping", {
        method: "POST",
        headers: {
          expect: "100-continue",
          te: "trailers",
          upgrade: "websocket",
          "proxy-authorization": "Basic abc",
        },
        body: "{}",
      }),
    );

    const headers = new Headers(getForwardedRequest().init.headers);
    for (const name of ["expect", "te", "upgrade", "proxy-authorization"]) {
      expect(headers.get(name)).toBeNull();
    }
  });

  it("answers 502 when the API can't be reached", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    const res = await GET(new Request("http://web.test/api/trpc/health.ping"));

    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: COMMON_ERRORS.badGateway });
  });

  it("fails loudly when API_URL is missing", async () => {
    vi.stubEnv("API_URL", "");

    await expect(
      GET(new Request("http://web.test/api/trpc/health/ping")),
    ).rejects.toThrow("API_URL is not set");
  });
});
