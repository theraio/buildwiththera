// Same border/focus/invalid recipe as `inputVariants`, applied to the <textarea>
// itself (there is no wrapper, so state comes from the element, not `has-[...]`).
export const TEXTAREA_CLASS_NAME = [
  "block min-h-24 w-full resize-y px-4 py-2", // layout
  "rounded-md border border-input bg-transparent", // shape
  "text-sm text-foreground placeholder:text-muted-foreground outline-none transition-colors", // text
  "hover:border-primary focus:border-primary focus:ring-4 focus:ring-action/35", // hover & focus state: the lime halo marks the field in use
  "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50", // disabled state
  "aria-[invalid=true]:border-destructive aria-[invalid=true]:focus:outline-2 aria-[invalid=true]:focus:outline-offset-2 aria-[invalid=true]:focus:outline-destructive", // invalid state
].join(" ");
