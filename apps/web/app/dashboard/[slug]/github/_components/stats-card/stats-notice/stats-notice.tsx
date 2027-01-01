import type { StatsNoticeProps } from "./types";

export default function StatsNotice({ role, children }: StatsNoticeProps) {
  return (
    <p role={role} className="flex items-start gap-2 text-sm text-foreground">
      <span
        aria-hidden
        className="mt-1.5 size-1.5 shrink-0 rounded-full bg-destructive"
      />
      <span>{children}</span>
    </p>
  );
}
