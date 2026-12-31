import { describe, expect, it, vi } from "vitest";
import { createFileUrlResolver } from "./create-file-url-resolver";

describe("createFileUrlResolver", () => {
  it("turns a thera-file reference into the presigned link", async () => {
    const fetchUrl = vi.fn().mockResolvedValue("https://s3.test/signed");
    const resolve = createFileUrlResolver(fetchUrl);

    await expect(resolve("thera-file:abc")).resolves.toBe(
      "https://s3.test/signed",
    );
    expect(fetchUrl).toHaveBeenCalledWith("abc");
  });

  it("passes any other URL through untouched", async () => {
    const fetchUrl = vi.fn();
    const resolve = createFileUrlResolver(fetchUrl);

    await expect(resolve("https://example.com/a.png")).resolves.toBe(
      "https://example.com/a.png",
    );
    expect(fetchUrl).not.toHaveBeenCalled();
  });

  it("reuses a link until a minute before it expires, then asks for a fresh one", async () => {
    let time = 0;
    const fetchUrl = vi
      .fn()
      .mockResolvedValueOnce("first")
      .mockResolvedValueOnce("second");
    const resolve = createFileUrlResolver(fetchUrl, () => time);

    expect(await resolve("thera-file:abc")).toBe("first");
    time = 239_000;
    expect(await resolve("thera-file:abc")).toBe("first");
    time = 241_000;
    expect(await resolve("thera-file:abc")).toBe("second");
    expect(fetchUrl).toHaveBeenCalledTimes(2);
  });

  it("doesn't remember a failed lookup", async () => {
    const fetchUrl = vi
      .fn()
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce("ok");
    const resolve = createFileUrlResolver(fetchUrl);

    await expect(resolve("thera-file:abc")).rejects.toThrow("boom");
    await Promise.resolve();
    await expect(resolve("thera-file:abc")).resolves.toBe("ok");
  });
});
