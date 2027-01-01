import { GitBranch } from "lucide-react";
import { IconProps } from "./icon-props";

function GitBranchIcon({
  "aria-hidden": ariaHidden = true,
  "aria-label": ariaLabel,
  ...props
}: IconProps) {
  return (
    <GitBranch
      aria-hidden={ariaHidden ?? !ariaLabel}
      aria-label={ariaLabel}
      {...props}
    />
  );
}

export default GitBranchIcon;
