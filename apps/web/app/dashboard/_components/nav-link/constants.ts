import { FOCUS_RING_INSET } from "~/utils/focus-ring";

export const NAV_LINK_CLASS = `flex min-w-0 items-center gap-2 text-sm transition-colors [&_svg]:size-4 [&_svg]:shrink-0 ${FOCUS_RING_INSET}`;

export const NAV_LINK_ACTIVE_CLASS =
  "bg-accent font-medium text-accent-foreground";

export const NAV_LINK_IDLE_CLASS =
  "text-muted-foreground hover:bg-accent/60 hover:text-accent-foreground";

/** Shape of a link in the sidebar's lists. */
export const SIDEBAR_LINK_CLASS = "h-8 rounded-lg px-2";
