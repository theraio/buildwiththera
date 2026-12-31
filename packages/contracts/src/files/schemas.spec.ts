import { describe, expect, it } from "vitest";
import {
  ALLOWED_FILE_MIME_TYPES,
  FILE_ERRORS,
  FILE_EXTENSIONS,
  MAX_FILE_BYTES,
  MAX_UPLOAD_BODY_BYTES,
} from "./constants.ts";
import { fileIdInputSchema, uploadFieldsSchema } from "./schemas.ts";

describe("file contracts", () => {
  it("rejects an id that isn't a uuid with the contract key", () => {
    const result = fileIdInputSchema.safeParse({ id: "nope" });

    expect(result.error?.issues[0]?.message).toBe(FILE_ERRORS.idInvalid);
  });

  it("takes a client and an optional page for an upload", () => {
    const clientId = crypto.randomUUID();

    expect(uploadFieldsSchema.safeParse({ clientId }).success).toBe(true);
    expect(
      uploadFieldsSchema.safeParse({ clientId, pageId: crypto.randomUUID() })
        .success,
    ).toBe(true);
    expect(uploadFieldsSchema.safeParse({ pageId: clientId }).success).toBe(
      false,
    );
  });

  it("allows exactly the PDF, image, video and font types", () => {
    expect([...ALLOWED_FILE_MIME_TYPES].sort()).toEqual(
      Object.keys(FILE_EXTENSIONS).sort(),
    );
    expect(ALLOWED_FILE_MIME_TYPES).toContain("application/pdf");
    expect(ALLOWED_FILE_MIME_TYPES).toContain("image/avif");
    expect(ALLOWED_FILE_MIME_TYPES).toContain("video/mp4");
    expect(ALLOWED_FILE_MIME_TYPES).not.toContain("text/html");
  });

  it("leaves room for multipart framing above the file cap", () => {
    expect(MAX_UPLOAD_BODY_BYTES).toBeGreaterThan(MAX_FILE_BYTES);
  });
});
