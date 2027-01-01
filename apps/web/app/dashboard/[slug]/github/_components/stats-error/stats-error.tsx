import { Button } from "~/components/ui";
import type { StatsErrorProps } from "./types";

export default function StatsError({ message, onRetry }: StatsErrorProps) {
  return (
    <div className="flex flex-col items-start gap-3">
      <p role="alert" className="text-sm text-foreground">
        {message}
      </p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
