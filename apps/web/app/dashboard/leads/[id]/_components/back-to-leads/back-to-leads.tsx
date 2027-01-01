import Link from "next/link";
import { ROUTES } from "~/app/_constants/routes";
import { ChevronLeftIcon } from "~/components/icons";
import { FOCUS_RING } from "~/utils/focus-ring";

export default function BackToLeads() {
  return (
    <Link
      href={ROUTES.LEADS}
      className={`inline-flex items-center gap-1 rounded-sm text-sm text-muted-foreground hover:text-foreground ${FOCUS_RING}`}
    >
      <ChevronLeftIcon className="size-4" />
      Back to leads
    </Link>
  );
}
