/** Where the uploads go: a private S3 bucket, reached with the uploads-only IAM user. */
export type StorageConfig = {
  bucket: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  /** Another S3-compatible server (`AWS_ENDPOINT_URL`), for local testing. Unset means AWS. */
  endpoint: string | null;
};

/** The two things the API does with S3. Specs swap it for a fake. */
export type Storage = {
  /** Stores an object, replacing any at `key`. */
  put: (input: {
    key: string;
    body: Uint8Array;
    contentType: string;
    contentDisposition: string;
  }) => Promise<void>;
  /** A link to read the object at `key` that stops working after `expiresInSeconds`. */
  getSignedUrl: (key: string, expiresInSeconds: number) => Promise<string>;
};
