import {
  API_PATHS,
  OAUTH_WELL_KNOWN_PATHS,
  PROXY_PATHS,
} from "@thera/contracts/routes";
import { createApiProxy } from "~/utils/api-proxy";

// `/api/mcp` on this origin, forwarded to the API's `/mcp`: the connector's public URL, since only
// this origin is public. It forwards `Authorization` and passes the API's `WWW-Authenticate`
// challenge back, which is how a client finds the metadata below. GET is forwarded too, so the
// API's 405 reaches the client.
// None of these use the session, so cookies never cross them.
const mcp = createApiProxy(PROXY_PATHS.mcp, API_PATHS.mcp, undefined, false);

// The OAuth discovery documents at this origin's root (`/.well-known/<name>[/<resource or issuer
// path>]`), forwarded to the same paths on the API, where the auth handler answers them.
const protectedResource = createApiProxy(
  OAUTH_WELL_KNOWN_PATHS.protectedResource,
  OAUTH_WELL_KNOWN_PATHS.protectedResource,
  undefined,
  false,
);
const authorizationServer = createApiProxy(
  OAUTH_WELL_KNOWN_PATHS.authorizationServer,
  OAUTH_WELL_KNOWN_PATHS.authorizationServer,
  undefined,
  false,
);

export {
  authorizationServer as authorizationServerMetadata,
  mcp as GET,
  mcp as POST,
  protectedResource as protectedResourceMetadata,
};
