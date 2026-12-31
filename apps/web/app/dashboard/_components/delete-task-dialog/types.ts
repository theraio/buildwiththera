export interface DeleteTaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskTitle: string;
  pending: boolean;
  error?: string;
  onConfirm: () => void;
}
