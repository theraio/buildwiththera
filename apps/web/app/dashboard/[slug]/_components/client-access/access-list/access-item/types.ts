import type { RemovableAccess } from "~/app/dashboard/[slug]/_components/remove-access-dialog/types";
import type { RouterOutputs } from "~/widgets/trpc/client";

export type AccessEntry = RouterOutputs["access"]["list"][number];

export interface AccessItemProps {
  entry: AccessEntry;
  onRemove: (access: RemovableAccess) => void;
}
