import type { RouterOutputs } from "~/widgets/trpc/client";

/** A task as `task.list` returns it, with the client it belongs to. */
export type TaskItem = RouterOutputs["task"]["list"][number];
