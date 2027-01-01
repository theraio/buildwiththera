import Link from "next/link";
import { Button } from "~/components/ui";
import { getWorkspacePath } from "../../../../_utils/paths";
import ConvertLeadDialog from "../convert-lead-dialog";
import type { LeadWorkspaceActionProps } from "./types";

export default function LeadWorkspaceAction({
  lead,
}: LeadWorkspaceActionProps) {
  if (lead.client) {
    return (
      <Button asChild variant="outline">
        <Link href={getWorkspacePath(lead.client.slug)}>Open workspace</Link>
      </Button>
    );
  }

  return <ConvertLeadDialog lead={lead} />;
}
