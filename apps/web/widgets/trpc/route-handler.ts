import { createApiProxy } from "~/utils/api-proxy";
import { API_TRPC_PATH, TRPC_PROXY_PATH } from "./constants";

// `/api/trpc/*` (e.g. `/api/trpc/health.ping`) on this origin, forwarded to the API's `/trpc/*`.
const handler = createApiProxy(TRPC_PROXY_PATH, API_TRPC_PATH);

export { handler as GET, handler as POST };
