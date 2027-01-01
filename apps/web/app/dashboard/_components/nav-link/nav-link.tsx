import Link from "next/link";
import { ConditionalContainer } from "~/components/ui";
import { cn } from "~/utils/cn";
import {
  NAV_LINK_ACTIVE_CLASS,
  NAV_LINK_CLASS,
  NAV_LINK_IDLE_CLASS,
} from "./constants";
import type { NavLinkProps } from "./types";

export default function NavLink({
  href,
  active,
  icon,
  className,
  children,
}: NavLinkProps) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        NAV_LINK_CLASS,
        active ? NAV_LINK_ACTIVE_CLASS : NAV_LINK_IDLE_CLASS,
        className,
      )}
    >
      {icon}
      <span className="truncate">{children}</span>
      {/* The brand's lit node marks where you are. */}
      <ConditionalContainer conditional={active}>
        <span
          aria-hidden
          className="ml-auto size-1.5 shrink-0 rounded-full bg-action shadow-[0_0_8px_1px_var(--color-action)]"
        />
      </ConditionalContainer>
    </Link>
  );
}
