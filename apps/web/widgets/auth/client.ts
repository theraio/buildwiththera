import { PROXY_PATHS } from "@thera/contracts/routes";
import { emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  basePath: PROXY_PATHS.auth,
  plugins: [emailOTPClient()],
});
