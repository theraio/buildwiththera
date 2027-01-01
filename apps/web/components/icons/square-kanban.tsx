import { SquareKanban } from "lucide-react";
import { IconProps } from "./icon-props";

function SquareKanbanIcon({
  "aria-hidden": ariaHidden = true,
  "aria-label": ariaLabel,
  ...props
}: IconProps) {
  return (
    <SquareKanban
      aria-hidden={ariaHidden ?? !ariaLabel}
      aria-label={ariaLabel}
      {...props}
    />
  );
}

export default SquareKanbanIcon;
