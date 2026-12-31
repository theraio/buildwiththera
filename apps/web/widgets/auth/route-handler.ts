import { API_PATHS, PROXY_PATHS } from "@thera/contracts/routes";
import { createApiProxy } from "~/utils/api-proxy";

// `/api/auth/*` on this origin, forwarded to the API's auth routes.
const handler = createApiProxy(PROXY_PATHS.auth, API_PATHS.auth);

export { handler as GET, handler as POST };
