import { Badge } from "~/components/ui";
import {
  LEAD_STATUS_BADGE_VARIANTS,
  LEAD_STATUS_LABELS,
} from "../../_constants/lead-statuses";
import type { LeadStatusBadgeProps } from "./types";

export default function LeadStatusBadge({ status }: LeadStatusBadgeProps) {
  return (
    <Badge variant={LEAD_STATUS_BADGE_VARIANTS[status]}>
      {LEAD_STATUS_LABELS[status]}
    </Badge>
  );
}
