export interface LinkRepoDialogProps {
  clientId: string;
  /** `owner/name` of the repos already linked, which can't be picked again. */
  linked: string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the repo's `owner/name` once it is linked. */
  onLinked: (fullName: string) => void;
}
