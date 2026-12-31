import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { Storage, StorageConfig } from "./types.ts";

/**
 * Builds the S3-backed storage.
 *
 * @param config - Bucket, region, the uploads IAM user's keys and an optional custom endpoint.
 * @returns The storage. The bucket stays private: reads only happen through short-lived presigned links.
 */
export function createStorage(config: StorageConfig): Storage {
  const s3 = new S3Client({
    region: config.region,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
    // Stand-ins like moto/MinIO address buckets by path, not by subdomain.
    ...(config.endpoint
      ? { endpoint: config.endpoint, forcePathStyle: true }
      : {}),
  });

  return {
    async put({ key, body, contentType, contentDisposition }) {
      await s3.send(
        new PutObjectCommand({
          Bucket: config.bucket,
          Key: key,
          Body: body,
          ContentType: contentType,
          ContentDisposition: contentDisposition,
        }),
      );
    },
    getSignedUrl: (key, expiresInSeconds) =>
      getSignedUrl(
        s3,
        new GetObjectCommand({ Bucket: config.bucket, Key: key }),
        {
          expiresIn: expiresInSeconds,
        },
      ),
  };
}
