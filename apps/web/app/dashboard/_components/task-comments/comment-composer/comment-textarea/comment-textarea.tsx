import { MAX_COMMENT_LENGTH } from "@thera/contracts/tasks";
import type { FormFieldRenderProps } from "~/components/ui";
import { inputVariants } from "~/components/ui/input";
import { cn } from "~/utils/cn";

export default function CommentTextarea({
  field,
  controlProps,
}: FormFieldRenderProps) {
  return (
    <textarea
      {...field}
      {...controlProps}
      rows={3}
      maxLength={MAX_COMMENT_LENGTH}
      placeholder="Leave a note… Markdown works: **bold**, - lists, `code`."
      className={cn(
        inputVariants(),
        "h-auto resize-y py-2.5 outline-none placeholder:text-muted-foreground",
      )}
    />
  );
}
