import { API_PATHS, PROXY_PATHS } from "@thera/contracts/routes";
import { createApiProxy } from "~/utils/api-proxy";

// `/api/trpc/*` (e.g. `/api/trpc/health.ping`) on this origin, forwarded to the API's `/trpc/*`.
const handler = createApiProxy(PROXY_PATHS.trpc, API_PATHS.trpc);

export { handler as GET, handler as POST };
