import type { ReactNode } from "react";

export interface StatsNoticeProps {
  /** `alert` for a message that has to be announced as it appears. */
  role?: "alert";
  children: ReactNode;
}
