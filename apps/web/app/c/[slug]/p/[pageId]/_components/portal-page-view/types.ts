import type { RouterOutputs } from "~/widgets/trpc/client";

export type PortalPageData = RouterOutputs["portal"]["page"];

export interface PortalPageViewProps {
  slug: string;
  page: PortalPageData;
}
