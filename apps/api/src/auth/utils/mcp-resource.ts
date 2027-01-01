import { joinPath, PROXY_PATHS } from "@thera/contracts/routes";
import { DEV_AUTH_ORIGIN } from "../constants.ts";
import type { AuthConfig } from "../types.ts";

/**
 * The MCP endpoint's public URL, which OAuth tokens are bound to (`aud`): the web origin's
 * `PROXY_PATHS.mcp`, not the API's own path, since the API has no public port.
 *
 * @param config - The auth settings (`baseUrl` falls back to the dev origin).
 * @returns The connector URL.
 */
export function getMcpResource(config: Pick<AuthConfig, "baseUrl">): string {
  return joinPath(config.baseUrl ?? DEV_AUTH_ORIGIN, PROXY_PATHS.mcp);
}
