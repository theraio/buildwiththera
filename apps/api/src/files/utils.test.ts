import { ALLOWED_FILE_MIME_TYPES } from "@thera/contracts/files";
import { describe, expect, it } from "vitest";
import { INLINE_MIME_TYPES } from "./constants.ts";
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
  it("is inline for raster images and videos only; PDFs, SVGs and fonts are attachments", () => {
    for (const mime of [
      "image/png",
      "image/jpeg",
      "image/webp",
      "image/gif",
      "image/avif",
      "video/mp4",
      "video/webm",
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

  it("only serves inline the types whose first bytes are checked", () => {
    const html = new TextEncoder().encode("<script>alert(1)</script>");

    expect(INLINE_MIME_TYPES).not.toContain("image/svg+xml");
    expect(INLINE_MIME_TYPES).not.toContain("application/pdf");
    for (const mime of ALLOWED_FILE_MIME_TYPES) {
      if (INLINE_MIME_TYPES.includes(mime)) {
        expect(matchesFileSignature(mime, html), mime).toBe(false);
      }
    }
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
  const bmp = (headerSize: number) => {
    const head = new Uint8Array(18);
    head.set(text("BM"));
    new DataView(head.buffer).setUint32(14, headerSize, true);
    return head;
  };
  const ftyp = (brand: string) => text(`\0\0\0\x18ftyp${brand}`);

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

  it("accepts the signatures of the other images and videos", () => {
    expect(matchesFileSignature("image/avif", ftyp("avif"))).toBe(true);
    expect(matchesFileSignature("image/heic", ftyp("heic"))).toBe(true);
    expect(matchesFileSignature("image/heif", ftyp("mif1"))).toBe(true);
    expect(matchesFileSignature("image/bmp", bmp(40))).toBe(true);
    expect(matchesFileSignature("image/tiff", bytes(0x49, 0x49, 0x2a, 0))).toBe(
      true,
    );
    expect(matchesFileSignature("image/tiff", bytes(0x4d, 0x4d, 0, 0x2a))).toBe(
      true,
    );
    expect(matchesFileSignature("image/x-icon", bytes(0, 0, 1, 0))).toBe(true);
    expect(
      matchesFileSignature("image/vnd.microsoft.icon", bytes(0, 0, 1, 0)),
    ).toBe(true);
    expect(matchesFileSignature("video/mp4", ftyp("isom"))).toBe(true);
    expect(matchesFileSignature("video/mp4", ftyp("mp42"))).toBe(true);
    expect(matchesFileSignature("video/quicktime", ftyp("qt  "))).toBe(true);
    expect(
      matchesFileSignature("video/quicktime", text("\0\0\0\x08moov")),
    ).toBe(true);
    expect(
      matchesFileSignature("video/webm", bytes(0x1a, 0x45, 0xdf, 0xa3)),
    ).toBe(true);
    expect(
      matchesFileSignature("video/x-matroska", bytes(0x1a, 0x45, 0xdf, 0xa3)),
    ).toBe(true);
    expect(matchesFileSignature("video/ogg", text("OggS"))).toBe(true);
    expect(matchesFileSignature("video/mpeg", bytes(0, 0, 1, 0xba))).toBe(true);
    expect(matchesFileSignature("video/mpeg", bytes(0, 0, 1, 0xb3))).toBe(true);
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
    // A "BM" without a DIB header size is not a bitmap.
    expect(matchesFileSignature("image/bmp", text("BM"))).toBe(false);
    expect(matchesFileSignature("image/bmp", text("BM" + "x".repeat(40)))).toBe(
      false,
    );
    // An unknown ftyp brand, or a HEIC, is no MP4; padding atoms don't make a MOV.
    expect(matchesFileSignature("video/mp4", ftyp("zzzz"))).toBe(false);
    expect(matchesFileSignature("video/mp4", ftyp("heic"))).toBe(false);
    expect(matchesFileSignature("video/quicktime", ftyp("isom"))).toBe(false);
    for (const atom of ["free", "skip", "wide"]) {
      expect(
        matchesFileSignature("video/quicktime", text(`\0\0\0\x08${atom}`)),
      ).toBe(false);
    }
    // A HEIC is not an AVIF, and a PNG is no video.
    expect(matchesFileSignature("image/avif", text("\0\0\0\x18ftypheic"))).toBe(
      false,
    );
    expect(
      matchesFileSignature("video/mp4", bytes(0x89, 0x50, 0x4e, 0x47)),
    ).toBe(false);
    expect(matchesFileSignature("video/webm", text("OggS"))).toBe(false);
  });

  it("refuses a type it has no case for", () => {
    expect(matchesFileSignature("text/html" as never, text("<html>"))).toBe(
      false,
    );
  });

  it("doesn't judge SVGs and fonts, which have no reliable signature", () => {
    expect(matchesFileSignature("image/svg+xml", text("<svg/>"))).toBe(true);
    expect(matchesFileSignature("font/woff2", text("anything"))).toBe(true);
  });
});
