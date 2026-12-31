import { Button } from "~/components/ui";
import { formatDate } from "~/utils/date";
import type { AccessItemProps } from "./types";

export default function AccessItem({ entry, onRemove }: AccessItemProps) {
  function handleRemove() {
    onRemove({ id: entry.id, email: entry.email });
  }

  return (
    <li className="flex items-center justify-between gap-3 px-4 py-2">
      <div className="flex min-w-0 flex-col">
        <span
          title={entry.email}
          className="truncate text-sm text-card-foreground"
        >
          {entry.email}
        </span>
        <span className="text-xs text-muted-foreground">
          Added {formatDate(new Date(entry.createdAt))}
        </span>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-label={`Remove access for ${entry.email}`}
        onClick={handleRemove}
      >
        Remove
      </Button>
    </li>
  );
}
