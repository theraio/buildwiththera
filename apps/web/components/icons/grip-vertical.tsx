import { IconProps } from "./icon-props";
import { GripVertical } from "lucide-react";

function GripVerticalIcon({
  "aria-hidden": ariaHidden = true,
  "aria-label": ariaLabel,
  ...props
}: IconProps) {
  return (
    <GripVertical
      aria-hidden={ariaHidden ?? !ariaLabel}
      aria-label={ariaLabel}
      {...props}
    />
  );
}

export default GripVerticalIcon;
