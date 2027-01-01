import { ListChecks } from "lucide-react";
import { IconProps } from "./icon-props";

function ListChecksIcon({
  "aria-hidden": ariaHidden = true,
  "aria-label": ariaLabel,
  ...props
}: IconProps) {
  return (
    <ListChecks
      aria-hidden={ariaHidden ?? !ariaLabel}
      aria-label={ariaLabel}
      {...props}
    />
  );
}

export default ListChecksIcon;
