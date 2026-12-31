export interface TaskLabelsInputProps {
  labels: string[];
  /** Called with the whole new list after a label is added or removed. */
  onChange: (labels: string[]) => void;
}
