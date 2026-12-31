import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "@thera/api/trpc";
import type { ReactNode } from "react";

export interface TrpcProviderProps {
  children: ReactNode;
}

/** What every procedure returns as the browser sees it (JSON: dates arrive as ISO strings). */
export type RouterOutputs = inferRouterOutputs<AppRouter>;
