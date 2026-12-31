import { PROXY_PATHS } from "@thera/contracts/routes";
import { createAuthClient } from "better-auth/react";

/** Better Auth's client, talking to the same-origin `/api/auth` proxy. */
export const authClient = createAuthClient({ basePath: PROXY_PATHS.auth });
