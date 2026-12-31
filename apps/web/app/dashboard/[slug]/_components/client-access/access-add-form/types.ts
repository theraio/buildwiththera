import type { addAccessInputSchema } from "@thera/contracts/access";
import type { UseFormResult } from "~/hooks/use-form";

export interface AccessAddFormProps {
  clientId: string;
  /** Owned by the parent, which moves focus to the email field after a removal. */
  form: UseFormResult<typeof addAccessInputSchema>;
}
