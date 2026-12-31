import type { z } from "zod";
import type { CODE_SCHEMA } from "./constants";

export type CodeFormValues = z.output<typeof CODE_SCHEMA>;

export interface CodeStepProps {
  email: string;
  onSignedIn: () => void | Promise<void>;
  /** Called with what to announce about the code (an empty string clears it). */
  onStatusChange: (message: string) => void;
  onChangeEmail: () => void;
}
