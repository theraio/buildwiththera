import { MAX_COMMENT_LENGTH } from "@thera/contracts/tasks";
import type { FormFieldRenderProps } from "~/components/ui";

export default function CommentTextarea({
  field,
  controlProps,
}: FormFieldRenderProps) {
  return (
    <textarea
      {...field}
      {...controlProps}
      rows={2}
      maxLength={MAX_COMMENT_LENGTH}
      placeholder="Write a comment"
      className="max-h-48 min-h-12 w-full resize-none bg-transparent px-3 pt-3 text-sm text-foreground outline-none placeholder:text-muted-foreground [field-sizing:content]"
    />
  );
}
