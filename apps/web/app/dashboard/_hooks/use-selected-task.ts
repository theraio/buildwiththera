"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { TASK_QUERY_PARAM } from "~/app/dashboard/_constants/tasks";

/**
 * The task whose sheet is open, kept in the URL (`?id=<uuid>`) so the address can be shared
 * and reopens it. Updates the URL in place, without a navigation.
 *
 * @returns The open task's id (if any) and a setter; `undefined` closes it.
 */
export function useSelectedTask(): [
  string | undefined,
  (taskId: string | undefined) => void,
] {
  // Null outside Next's router (specs): nothing is open then.
  const searchParams = useSearchParams();
  const [selectedId, setSelectedId] = useState(
    () => searchParams?.get(TASK_QUERY_PARAM) ?? undefined,
  );

  function select(taskId: string | undefined) {
    setSelectedId(taskId);
    const params = new URLSearchParams(window.location.search);
    if (taskId) params.set(TASK_QUERY_PARAM, taskId);
    else params.delete(TASK_QUERY_PARAM);
    const query = params.toString();
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${query ? `?${query}` : ""}`,
    );
  }

  return [selectedId, select];
}
