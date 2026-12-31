import { Badge } from "~/components/ui";
import {
  CLIENT_STATUS_BADGE_VARIANTS,
  CLIENT_STATUS_LABELS,
} from "../../_constants/client-statuses";
import type { ClientStatusBadgeProps } from "./types";

export default function ClientStatusBadge({ status }: ClientStatusBadgeProps) {
  return (
    <Badge variant={CLIENT_STATUS_BADGE_VARIANTS[status]}>
      {CLIENT_STATUS_LABELS[status]}
    </Badge>
  );
}
