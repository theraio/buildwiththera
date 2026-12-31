import type { ConditionalContainerProps } from "./types";

function ConditionalContainer({
  conditional,
  children,
}: ConditionalContainerProps) {
  return conditional ? children : null;
}

export default ConditionalContainer;
