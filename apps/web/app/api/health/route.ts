import { createApiProxy } from "~/utils/api-proxy";

// The API's own `GET /health` response, through this origin (also what the compose healthcheck probes).
export const GET = createApiProxy("/api/health", "/health");
