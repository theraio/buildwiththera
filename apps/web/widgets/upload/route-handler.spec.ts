import { MAX_UPLOAD_BODY_BYTES } from "@thera/contracts/files";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route-handler";

const fetchMock = vi.fn<typeof fetch>();

function upload(headers: Record<string, string> = {}, body = "x") {
  return POST(
    new Request("http://web.test/api/upload", {
      method: "POST",
      headers: {
        "content-type": "multipart/form-data; boundary=x",
        ...headers,
      },
      body,
    }),
  );
}

describe("upload proxy route", () => {
  beforeEach(() => {
    vi.stubEnv("API_URL", "http://api:3001");
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue(Response.json({ id: "f1" }));
  });
  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("forwards the multipart body and the session cookie to the API's /upload", async () => {
    const res = await upload({ cookie: "thera.session_token=abc" }, "--x--");

    expect(res.status).toBe(200);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe("http://api:3001/upload");
    const headers = new Headers(init!.headers);
    expect(headers.get("cookie")).toBe("thera.session_token=abc");
    expect(headers.get("content-type")).toBe("multipart/form-data; boundary=x");
    expect(await new Response(init!.body as ReadableStream).text()).toBe(
      "--x--",
    );
  });

  it("accepts a body declared at the API's upload limit and refuses one byte more, without calling the API", async () => {
    expect(
      (await upload({ "content-length": String(MAX_UPLOAD_BODY_BYTES) }))
        .status,
    ).toBe(200);
    fetchMock.mockClear();

    const res = await upload({
      "content-length": String(MAX_UPLOAD_BODY_BYTES + 1),
    });

    expect(res.status).toBe(413);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
