import type { RouterOutputs } from "~/widgets/trpc/client";

export interface DeleteClientDialogProps {
  client: RouterOutputs["client"]["get"];
}
