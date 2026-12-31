"use client";

import { createTRPCReact } from "@trpc/react-query";
import { httpBatchLink } from "@trpc/client";
import type { AppRouter } from "@thera/api/trpc";
import { MAX_BATCH_SIZE, PROXY_PATHS } from "@thera/contracts/routes";

export const trpc = createTRPCReact<AppRouter>();

/**
 * Builds the browser-side tRPC client. It calls this app's same-origin
 * `/api/trpc` proxy, which forwards to the API. `credentials: "include"`
 * ensures the httpOnly session cookie rides along automatically — no manual
 * header handling needed client-side.
 *
 * @returns A tRPC client bound to `/api/trpc`.
 */
export function createTrpcClient() {
  return trpc.createClient({
    links: [
      httpBatchLink({
        url: PROXY_PATHS.trpc,
        maxItems: MAX_BATCH_SIZE,
        fetch: (input, init) =>
          fetch(input, { ...init, credentials: "include" }),
      }),
    ],
  });
}
