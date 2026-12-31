import type { RouterOutputs } from "~/widgets/trpc/client";

export type PortalPageListEntry = RouterOutputs["portal"]["pages"][number];

export interface PortalPageListProps {
  slug: string;
  pages: PortalPageListEntry[];
  /** Moves focus to the heading on arrival (after signing in), so the new view is announced. */
  focusHeading: boolean;
  onSignedOut: () => void | Promise<void>;
}
