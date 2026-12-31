import { MAX_UPLOAD_BODY_BYTES } from "@thera/contracts/files";
import { API_PATHS, PROXY_PATHS } from "@thera/contracts/routes";
import { createApiProxy } from "~/utils/api-proxy";

// The body limit is the one the API enforces (shared through @thera/contracts). The proxy streams
// the body, so the web container never holds the file.
export const POST = createApiProxy(
  PROXY_PATHS.upload,
  API_PATHS.upload,
  MAX_UPLOAD_BODY_BYTES,
);
