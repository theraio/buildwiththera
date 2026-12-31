import type { PortalPage } from "@thera/contracts/portal";

export interface PortalPageViewProps {
  slug: string;
  /** As it arrives over JSON: `updatedAt` is an ISO string. */
  page: Omit<PortalPage, "updatedAt"> & { updatedAt: string | Date };
}
