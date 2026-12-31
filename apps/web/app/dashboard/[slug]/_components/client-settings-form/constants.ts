import { CLIENT_STATUSES } from "@thera/contracts/clients";
import { CLIENT_STATUS_LABELS } from "../../../_constants/client-statuses";

export const STATUS_ITEMS = CLIENT_STATUSES.map((status) => ({
  value: status,
  label: CLIENT_STATUS_LABELS[status],
}));

export const STATUS_LEGEND_ID = "client-status-legend";
