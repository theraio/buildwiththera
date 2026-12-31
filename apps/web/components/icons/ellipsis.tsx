import { IconProps } from "./icon-props";
import { Ellipsis } from "lucide-react";

function EllipsisIcon({
  "aria-hidden": ariaHidden = true,
  "aria-label": ariaLabel,
  ...props
}: IconProps) {
  return (
    <Ellipsis
      aria-hidden={ariaHidden ?? !ariaLabel}
      aria-label={ariaLabel}
      {...props}
    />
  );
}

export default EllipsisIcon;
