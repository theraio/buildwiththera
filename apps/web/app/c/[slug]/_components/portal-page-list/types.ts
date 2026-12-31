import type { PortalPageListItem } from "@thera/contracts/portal";

export interface PortalPageListProps {
  slug: string;
  /** As the browser gets them over JSON: `updatedAt` is an ISO string. */
  pages: (Omit<PortalPageListItem, "updatedAt"> & {
    updatedAt: string | Date;
  })[];
  /** Moves focus to the heading on arrival (after signing in), so the new view is announced. */
  focusHeading: boolean;
  onSignedOut: () => void | Promise<void>;
}
