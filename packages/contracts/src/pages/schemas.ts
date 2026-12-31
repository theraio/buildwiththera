import { z } from "zod";
import {
  MAX_CONTENT_DEPTH,
  MAX_CONTENT_LENGTH,
  MAX_ICON_LENGTH,
  MAX_TITLE_LENGTH,
  PAGE_ERRORS,
  PAGE_KINDS,
} from "./constants.ts";

const idSchema = z.uuid(PAGE_ERRORS.idInvalid);

const titleSchema = z
  .string({ error: PAGE_ERRORS.titleInvalid })
  .trim()
  .min(1, PAGE_ERRORS.titleInvalid)
  .max(MAX_TITLE_LENGTH, PAGE_ERRORS.titleInvalid)
  .refine(isStorableText, PAGE_ERRORS.titleInvalid);

const iconSchema = z
  .string({ error: PAGE_ERRORS.iconInvalid })
  .trim()
  .min(1, PAGE_ERRORS.iconInvalid)
  .max(MAX_ICON_LENGTH, PAGE_ERRORS.iconInvalid)
  .refine(isStorableText, PAGE_ERRORS.iconInvalid)
  .nullable();

// A lone half of a surrogate pair: not valid text, and Postgres' jsonb refuses it.
const LONE_SURROGATE =
  /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

/** Whether a string (a value or a key) can be stored in `jsonb`: no NUL, no lone surrogate. */
export function isStorableText(text: string): boolean {
  return !text.includes("\u0000") && !LONE_SURROGATE.test(text);
}

/**
 * Whether `content` is safe to store: no deeper than `MAX_CONTENT_DEPTH` and only storable text.
 * Walks with its own stack, not recursion, so input nested a million levels deep is refused
 * instead of overflowing the call stack.
 */
function isStorableContent(content: unknown[]): boolean {
  const pending: [value: unknown, depth: number][] = [[content, 1]];

  for (let next = pending.pop(); next; next = pending.pop()) {
    const [value, depth] = next;
    if (typeof value === "string") {
      if (!isStorableText(value)) return false;
    } else if (typeof value === "object" && value !== null) {
      if (depth > MAX_CONTENT_DEPTH) return false;
      const entries = Array.isArray(value)
        ? value.map((item): [string, unknown] => ["", item])
        : Object.entries(value);
      for (const [key, item] of entries) {
        if (!isStorableText(key)) return false;
        pending.push([item, depth + 1]);
      }
    }
  }
  return true;
}

// BlockNote's blocks: only that it's a list of storable values within the size cap is checked, not
// each block's shape. One check, not a chain: zod runs every refinement even after one fails, and
// the size check serializes the content, which is only safe once the depth is known to be small.
/** BlockNote's blocks as the API stores them: shared by page content and task descriptions. */
export const pageContentSchema = z
  .array(z.unknown(), { error: PAGE_ERRORS.contentInvalid })
  .refine(
    (blocks) =>
      isStorableContent(blocks) &&
      JSON.stringify(blocks).length <= MAX_CONTENT_LENGTH,
    PAGE_ERRORS.contentInvalid,
  );

const positionSchema = z
  .number({ error: PAGE_ERRORS.positionInvalid })
  .int(PAGE_ERRORS.positionInvalid)
  .min(0, PAGE_ERRORS.positionInvalid);

export const pageTreeInputSchema = z.object({
  clientId: z.uuid(PAGE_ERRORS.idInvalid),
});

export const pageIdInputSchema = z.object({ id: idSchema });

/** The title field on its own, for the editor's autosaving title. */
export const pageTitleInputSchema = z.object({ title: titleSchema });

export const createPageInputSchema = z.object({
  clientId: z.uuid(PAGE_ERRORS.idInvalid),
  parentId: idSchema.optional(),
  title: titleSchema,
});

// Only the fields sent change; `icon: null` clears it.
export const updatePageInputSchema = z.object({
  id: idSchema,
  title: titleSchema.optional(),
  icon: iconSchema.optional(),
  content: pageContentSchema.optional(),
});

// `parentId: null` moves the page to the top level. `position` is clamped to the last slot.
export const movePageInputSchema = z.object({
  id: idSchema,
  parentId: idSchema.nullable(),
  position: positionSchema,
});

export const setPageSharedInputSchema = z.object({
  id: idSchema,
  shared: z.boolean(),
});

export const pageSchema = z.object({
  id: z.uuid(),
  clientId: z.uuid(),
  parentId: z.uuid().nullable(),
  kind: z.enum(PAGE_KINDS),
  title: z.string(),
  icon: z.string().nullable(),
  content: z.array(z.unknown()),
  position: z.number().int(),
  shared: z.boolean(),
  updatedAt: z.date(),
});

/** A page in the tree: everything but its (large) content, which `page.get` returns. */
export const pageTreeItemSchema = pageSchema.omit({ content: true });
