import { createApiProxy } from "~/utils/api-proxy";
import { AUTH_PROXY_PATH } from "./constants";

// `/api/auth/*` on this origin, forwarded to the API's auth routes at the same path.
const handler = createApiProxy(AUTH_PROXY_PATH, AUTH_PROXY_PATH);

export { handler as GET, handler as POST };
