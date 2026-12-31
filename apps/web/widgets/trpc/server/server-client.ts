import { API_PATHS, MAX_BATCH_SIZE } from "@thera/contracts/routes";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import type { AppRouter } from "@thera/api/trpc";
import { cookies, headers } from "next/headers";
import { getApiUrl, getClientIp } from "~/utils/api-proxy";

/**
 * Builds a tRPC client for Server Components and Server Actions. It calls the API directly over
 * HTTP and forwards the incoming request's cookies, so procedures see the same session as the
 * browser does, and its client IP, so the API's per-IP rate limit tells visitors apart.
 *
 * @returns A client exposing every procedure as `.query()`/`.mutate()`.
 */
export async function createServerClient() {
  const cookieHeader = (await cookies()).toString();
  const clientIp = getClientIp(await headers());

  return createTRPCClient<AppRouter>({
    links: [
      httpBatchLink({
        url: getApiUrl(API_PATHS.trpc),
        maxItems: MAX_BATCH_SIZE,
        headers: () => ({
          ...(cookieHeader ? { cookie: cookieHeader } : {}),
          ...(clientIp ? { "x-forwarded-for": clientIp } : {}),
        }),
      }),
    ],
  });
}
