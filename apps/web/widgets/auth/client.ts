import { createAuthClient } from "better-auth/react";
import { AUTH_PROXY_PATH } from "./constants";

/** Better Auth's client, talking to the same-origin `/api/auth` proxy. */
export const authClient = createAuthClient({ basePath: AUTH_PROXY_PATH });
