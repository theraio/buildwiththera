import type { RouterOutputs } from "~/widgets/trpc/client";

export interface WorkspaceSidebarProps {
  slug: string;
  /** The client the server layout already fetched, so the sidebar renders without a loading state. */
  initialClient: RouterOutputs["client"]["get"];
}
