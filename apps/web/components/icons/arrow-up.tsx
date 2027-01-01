import { ArrowUp } from "lucide-react";
import { IconProps } from "./icon-props";

function ArrowUpIcon({
  "aria-hidden": ariaHidden = true,
  "aria-label": ariaLabel,
  ...props
}: IconProps) {
  return (
    <ArrowUp
      aria-hidden={ariaHidden ?? !ariaLabel}
      aria-label={ariaLabel}
      {...props}
    />
  );
}

export default ArrowUpIcon;
