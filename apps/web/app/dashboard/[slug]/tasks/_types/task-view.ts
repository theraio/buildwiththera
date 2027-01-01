import type { TASK_VIEWS } from "~/app/dashboard/[slug]/tasks/_constants/task-views";

export type TaskView = (typeof TASK_VIEWS)[number];
