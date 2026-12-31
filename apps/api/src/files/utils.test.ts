import { describe, expect, it } from "vitest";
import {
  getAllowedMimeType,
  getContentDisposition,
  getSafeFileName,
  getStorageKey,
  matchesFileSignature,
} from "./utils.ts";

describe("getAllowedMimeType", () => {
  it("accepts the allowlist, ignoring case and parameters", () => {
    expect(getAllowedMimeType("application/pdf")).toBe("application/pdf");
    expect(getAllowedMimeType("IMAGE/PNG")).toBe("image/png");
    expect(getAllowedMimeType("image/svg+xml; charset=utf-8")).toBe(
      "image/svg+xml",
    );
  });

  it("refuses anything else, including prototype keys", () => {
    expect(getAllowedMimeType("text/html")).toBeNull();
    expect(getAllowedMimeType("")).toBeNull();
    expect(getAllowedMimeType("constructor")).toBeNull();
    expect(getAllowedMimeType("__proto__")).toBeNull();
  });
});

describe("getStorageKey", () => {
  it("builds uploads/<clientId>/<id><ext>", () => {
    expect(getStorageKey("c1", "f1", "image/jpeg")).toBe("uploads/c1/f1.jpg");
  });
});

describe("getContentDisposition", () => {
  it("is inline for raster images only; PDFs, SVGs and fonts are attachments", () => {
    for (const mime of [
      "image/png",
      "image/jpeg",
      "image/webp",
      "image/gif",
    ] as const) {
      expect(getContentDisposition("a", mime)).toMatch(/^inline;/);
    }
    expect(getContentDisposition("a.pdf", "application/pdf")).toMatch(
      /^attachment;/,
    );
    expect(getContentDisposition("a.svg", "image/svg+xml")).toMatch(
      /^attachment;/,
    );
    expect(getContentDisposition("a.otf", "font/otf")).toMatch(/^attachment;/);
  });

  it("keeps odd names a valid header", () => {
    const value = getContentDisposition('Año "nuevo"\\.pdf', "application/pdf");

    expect(value).toBe(
      `attachment; filename="A_o _nuevo__.pdf"; filename*=UTF-8''A%C3%B1o%20%22nuevo%22%5C.pdf`,
    );
    expect(value).toMatch(/^[\x20-\x7e]*$/);
  });
});

describe("getSafeFileName", () => {
  it("drops directories and control characters", () => {
    expect(getSafeFileName("../../etc/passwd")).toBe("passwd");
    expect(getSafeFileName("C:\\x\\a.pdf")).toBe("a.pdf");
    expect(getSafeFileName("a\r\nb.pdf")).toBe("ab.pdf");
  });

  it("strips bidi controls that disguise an extension", () => {
    expect(getSafeFileName("evil\u202Efdp.exe")).toBe("evilfdp.exe");
    expect(getSafeFileName("a\u2066b\u2069c\u202A\u202B\u202C\u202D.pdf")).toBe(
      "abc.pdf",
    );
  });

  it("bounds the length and never returns an empty name", () => {
    expect(getSafeFileName("x".repeat(500))).toHaveLength(255);
    expect(getSafeFileName("")).toBe("file");
    expect(getSafeFileName("a/")).toBe("file");
  });
});

describe("matchesFileSignature", () => {
  const bytes = (...values: number[]) => new Uint8Array(values);
  const text = (value: string) => new TextEncoder().encode(value);

  it("accepts the real signatures", () => {
    expect(matchesFileSignature("application/pdf", text("%PDF-1.4"))).toBe(
      true,
    );
    expect(matchesFileSignature("application/pdf", text("\n\n%PDF-1.4"))).toBe(
      true,
    );
    expect(
      matchesFileSignature(
        "image/png",
        bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a),
      ),
    ).toBe(true);
    expect(matchesFileSignature("image/jpeg", bytes(0xff, 0xd8, 0xff))).toBe(
      true,
    );
    expect(matchesFileSignature("image/gif", text("GIF87a"))).toBe(true);
    expect(matchesFileSignature("image/gif", text("GIF89a"))).toBe(true);
    expect(matchesFileSignature("image/webp", text("RIFF\0\0\0\0WEBP"))).toBe(
      true,
    );
  });

  it("rejects bytes that aren't the declared type", () => {
    expect(matchesFileSignature("application/pdf", text("<html>"))).toBe(false);
    expect(matchesFileSignature("image/png", bytes(0xff, 0xd8, 0xff))).toBe(
      false,
    );
    expect(matchesFileSignature("image/jpeg", text("GIF89a"))).toBe(false);
    expect(matchesFileSignature("image/webp", text("RIFF\0\0\0\0WAVE"))).toBe(
      false,
    );
    expect(matchesFileSignature("image/png", new Uint8Array())).toBe(false);
  });

  it("doesn't judge SVGs and fonts, which have no reliable signature", () => {
    expect(matchesFileSignature("image/svg+xml", text("<svg/>"))).toBe(true);
    expect(matchesFileSignature("font/woff2", text("anything"))).toBe(true);
  });
});
