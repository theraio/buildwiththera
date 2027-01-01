import type { ReactNode } from "react";

export interface NavLinkProps {
  href: string;
  active: boolean;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}
