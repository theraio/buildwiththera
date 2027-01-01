import type { ComboboxOption } from "~/components/ui";

export interface LinkRepoFormProps {
  clientId: string;
  options: ComboboxOption[];
  onClose: () => void;
  /** Called with the repo's `owner/name` once it is linked, so the dialog can close. */
  onLinked: (fullName: string) => void;
}
