import type { ReactNode } from "react";

export interface PageTitleProviderProps {
  /** The title the server rendered. */
  initialTitle: string;
  /** Shown after the title in the browser tab, like the server-rendered metadata. */
  clientName: string;
  children: ReactNode;
}
