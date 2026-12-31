import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createStorage } from "./storage.ts";

const CONFIG = {
  bucket: "thera-bucket",
  region: "us-east-1",
  accessKeyId: "AKIATEST",
  secretAccessKey: "secret",
  endpoint: null,
};

afterEach(() => vi.restoreAllMocks());

describe("createStorage", () => {
  it("puts the object with its type and disposition", async () => {
    const send = vi
      .spyOn(S3Client.prototype, "send")
      .mockResolvedValue({} as never);

    await createStorage(CONFIG).put({
      key: "uploads/c/f.pdf",
      body: new Uint8Array([1]),
      contentType: "application/pdf",
      contentDisposition: "inline",
    });

    const command = send.mock.calls[0][0] as PutObjectCommand;
    expect(command.input).toMatchObject({
      Bucket: "thera-bucket",
      Key: "uploads/c/f.pdf",
      ContentType: "application/pdf",
      ContentDisposition: "inline",
    });
  });

  it("signs a read link that expires after the given seconds", async () => {
    const url = new URL(
      await createStorage(CONFIG).getSignedUrl("uploads/c/f.pdf", 300),
    );

    expect(url.pathname).toBe("/uploads/c/f.pdf");
    expect(url.hostname).toBe("thera-bucket.s3.us-east-1.amazonaws.com");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("300");
    expect(url.searchParams.get("X-Amz-Signature")).toBeTruthy();
  });

  it("addresses the bucket by path on a custom endpoint", async () => {
    const url = new URL(
      await createStorage({
        ...CONFIG,
        endpoint: "http://moto:5000",
      }).getSignedUrl("uploads/c/f.pdf", 300),
    );

    expect(url.origin).toBe("http://moto:5000");
    expect(url.pathname).toBe("/thera-bucket/uploads/c/f.pdf");
  });
});
