export interface DeleteTaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskTitle: string;
  pending: boolean;
  /** Why the last delete failed, if it did. */
  error?: string;
  onConfirm: () => void;
}
