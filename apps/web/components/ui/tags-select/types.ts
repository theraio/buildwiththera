export interface TagsSelectProps {
  /** The tags chosen, in the order they were added. */
  value: string[];
  onValueChange: (value: string[]) => void;
  /** Tags to pick from (e.g. the ones already used elsewhere); chosen ones are listed too. */
  options?: string[];
  /** Shown on the trigger while nothing is chosen. */
  placeholder?: string;
  searchPlaceholder?: string;
  /** Singular name of an item, for the trigger's text and the create action ("tag"). */
  itemName?: string;
  /** No more than this many can be chosen or created. */
  max?: number;
  /** A new tag longer than this can't be created. */
  maxLength?: number;
  disabled?: boolean;
  className?: string;
  id?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}
