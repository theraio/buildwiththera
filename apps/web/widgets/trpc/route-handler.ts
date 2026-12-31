import {
  API_PATHS,
  MAX_TRPC_BODY_BYTES,
  PROXY_PATHS,
} from "@thera/contracts/routes";
import { createApiProxy } from "~/utils/api-proxy";

// `/api/trpc/*` (e.g. `/api/trpc/health.ping`) on this origin, forwarded to the API's `/trpc/*`.
const handler = createApiProxy(
  PROXY_PATHS.trpc,
  API_PATHS.trpc,
  MAX_TRPC_BODY_BYTES,
);

export { handler as GET, handler as POST };
