"use client";

import { useQueryClient } from "@tanstack/react-query";
import { getQueryKey } from "@trpc/react-query";

type Procedure = Parameters<typeof getQueryKey>[0];

/**
 * Gives a function that marks a query procedure's cached results stale and refetches the ones
 * on screen. Stands in for `trpc.useUtils()`, whose type breaks while the API has a router
 * named `client` (it collides with the utils' own `client` property).
 *
 * @returns `invalidate(procedure, input?)`: without an input it covers every input of the procedure.
 */
export function useInvalidate() {
  const queryClient = useQueryClient();

  return function invalidate(procedure: Procedure, input?: unknown) {
    return queryClient.invalidateQueries({
      queryKey: getQueryKey(procedure, input, "query"),
    });
  };
}
