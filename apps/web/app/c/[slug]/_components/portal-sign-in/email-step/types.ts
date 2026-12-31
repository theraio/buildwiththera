import type { z } from "zod";
import type { EMAIL_SCHEMA } from "./constants";

export type EmailFormValues = z.output<typeof EMAIL_SCHEMA>;

export interface EmailStepProps {
  /** What the field starts with: the address typed before, when coming back to this step. */
  defaultEmail: string;
  /** Moves focus to the field on arrival, when the visitor came back to this step. */
  focusField: boolean;
  onCodeSent: (email: string) => void;
}
