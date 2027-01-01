import { TEXTAREA_CLASS_NAME } from "./constants";
import { TextareaProps } from "./types";
import { cn } from "~/utils/cn";

function Textarea({ className, ...props }: TextareaProps) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(TEXTAREA_CLASS_NAME, className)}
      {...props}
    />
  );
}

export default Textarea;
