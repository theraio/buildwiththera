import { ChevronDownIcon, ChevronUpIcon } from "~/components/icons";
import { ConditionalContainer } from "~/components/ui";
import { FOCUS_RING } from "~/utils/focus-ring";
import type { IncomeSortHeaderProps } from "./types";

const ARIA_SORT = {
  asc: "ascending",
  desc: "descending",
} as const;

export default function IncomeSortHeader({
  sort,
  onToggle,
}: IncomeSortHeaderProps) {
  return (
    <th
      scope="col"
      aria-sort={sort ? ARIA_SORT[sort] : "none"}
      className="px-4 py-3 text-left text-xs font-medium text-muted-foreground"
    >
      <button
        type="button"
        onClick={onToggle}
        className={`inline-flex items-center gap-1 rounded-sm hover:text-foreground ${FOCUS_RING}`}
      >
        Income
        <ConditionalContainer conditional={sort === "asc"}>
          <ChevronUpIcon className="size-3" />
        </ConditionalContainer>
        <ConditionalContainer conditional={sort === "desc"}>
          <ChevronDownIcon className="size-3" />
        </ConditionalContainer>
      </button>
    </th>
  );
}
