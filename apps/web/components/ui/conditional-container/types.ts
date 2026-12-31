import type { ReactNode } from "react";

export interface ConditionalContainerProps {
  /** Renders `children` when true, nothing otherwise. */
  conditional: boolean;
  children: ReactNode;
}
