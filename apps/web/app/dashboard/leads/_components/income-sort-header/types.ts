import type { IncomeSort } from "../../_types/lead-list-view";

export interface IncomeSortHeaderProps {
  sort: IncomeSort;
  onToggle: () => void;
}
