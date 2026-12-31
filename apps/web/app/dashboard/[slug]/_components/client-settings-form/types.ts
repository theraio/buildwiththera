import type { RouterOutputs } from "~/widgets/trpc/client";

export interface ClientSettingsFormProps {
  client: RouterOutputs["client"]["get"];
}
