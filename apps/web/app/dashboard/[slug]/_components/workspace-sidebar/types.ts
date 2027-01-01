import type { RouterOutputs } from "~/widgets/trpc/client";

export interface WorkspaceSidebarProps {
  slug: string;
  /** A client already fetched, so the sidebar renders without a loading state. */
  initialClient?: RouterOutputs["client"]["get"];
}
