import Link from "next/link";
import { getLeadPath } from "~/app/dashboard/_utils/paths";
import { FOCUS_RING } from "~/utils/focus-ring";
import { formatIncome } from "../../_utils/format-income";
import LeadStatusBadge from "../lead-status-badge";
import type { LeadRowProps } from "./types";

export default function LeadRow({ lead }: LeadRowProps) {
  return (
    <tr className="border-t border-border align-top transition-colors hover:bg-secondary">
      <th scope="row" className="min-w-48 px-4 py-3 text-left font-normal">
        <Link
          href={getLeadPath(lead.id)}
          className={`block rounded-sm text-sm font-semibold text-foreground hover:underline ${FOCUS_RING}`}
        >
          {lead.name}
        </Link>
        <span className="block text-xs text-muted-foreground">
          @{lead.instagramHandle}
        </span>
      </th>
      <td className="min-w-40 px-4 py-3 text-sm text-muted-foreground">
        {lead.sells ?? "—"}
      </td>
      <td className="min-w-40 px-4 py-3 text-sm text-muted-foreground">
        {lead.audience ?? "—"}
      </td>
      <td className="px-4 py-3 text-sm whitespace-nowrap text-muted-foreground">
        {formatIncome(lead.income)}
      </td>
      <td className="px-4 py-3">
        <LeadStatusBadge status={lead.status} />
      </td>
    </tr>
  );
}
