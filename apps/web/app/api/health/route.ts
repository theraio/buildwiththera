import { API_PATHS, PROXY_PATHS } from "@thera/contracts/routes";
import { createApiProxy } from "~/utils/api-proxy";

// The API's own `GET /health` response, through this origin (also what the compose healthcheck probes).
export const GET = createApiProxy(PROXY_PATHS.health, API_PATHS.health);
