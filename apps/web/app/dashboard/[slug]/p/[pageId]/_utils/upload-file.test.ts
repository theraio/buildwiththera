import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_FILE_BYTES } from "@thera/contracts/files";
import { uploadFile } from "./upload-file";

const TARGET = {
  clientId: "6b1f2f2e-5d6f-4c0e-9a55-1f6a2f6c0001",
  pageId: "6b1f2f2e-5d6f-4c0e-9a55-1f6a2f6c0002",
};
const FILE_ID = "6b1f2f2e-5d6f-4c0e-9a55-1f6a2f6c0003";

const fetchMock = vi.fn<typeof fetch>();
const pdf = new File(["%PDF"], "a.pdf", { type: "application/pdf" });

describe("uploadFile", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue(
      Response.json({
        id: FILE_ID,
        name: "a.pdf",
        mime: "application/pdf",
        size: 4,
      }),
    );
  });
  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
  });

  it("posts the file with its client and page, and returns the stable reference", async () => {
    await expect(uploadFile(pdf, TARGET)).resolves.toBe(
      `thera-file:${FILE_ID}`,
    );

    const [url, init] = fetchMock.mock.calls[0]!;
    const body = init!.body as FormData;
    expect(url).toBe("/api/upload");
    expect(init!.method).toBe("POST");
    expect(init!.credentials).toBe("include");
    expect(body.get("clientId")).toBe(TARGET.clientId);
    expect(body.get("pageId")).toBe(TARGET.pageId);
    expect((body.get("file") as File).name).toBe("a.pdf");
  });

  it("refuses a disallowed type or an oversized file without sending anything", async () => {
    const html = new File(["x"], "a.html", { type: "text/html" });
    const big = new File(["x"], "big.pdf", { type: "application/pdf" });
    Object.defineProperty(big, "size", { value: MAX_FILE_BYTES + 1 });

    await expect(uploadFile(html, TARGET)).rejects.toThrow(
      "files.typeNotAllowed",
    );
    await expect(uploadFile(big, TARGET)).rejects.toThrow("files.tooLarge");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("throws the API's error key when it refuses the upload", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ error: "files.tooLarge" }, { status: 413 }),
    );

    await expect(uploadFile(pdf, TARGET)).rejects.toThrow("files.tooLarge");
  });

  it("throws a generic key when the request fails or the answer isn't JSON", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("network"));
    await expect(uploadFile(pdf, TARGET)).rejects.toThrow("files.uploadFailed");

    fetchMock.mockResolvedValueOnce(new Response("<html>", { status: 502 }));
    await expect(uploadFile(pdf, TARGET)).rejects.toThrow("files.uploadFailed");
  });
});
