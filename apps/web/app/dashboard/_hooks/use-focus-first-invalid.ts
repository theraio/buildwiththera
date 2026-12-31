import { useEffect, useRef, useState } from "react";

/**
 * Moves focus to a form's first invalid field after a failed submit (WCAG 3.3.1), once React has
 * rendered the errors.
 *
 * @returns `formRef` for the `<form>`, and `focusFirstInvalid` to call right after setting the errors.
 */
export function useFocusFirstInvalid() {
  const formRef = useRef<HTMLFormElement>(null);
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    if (attempts === 0) return;
    formRef.current
      ?.querySelector<HTMLElement>('[aria-invalid="true"]')
      ?.focus();
  }, [attempts]);

  return {
    formRef,
    focusFirstInvalid: () => setAttempts((count) => count + 1),
  };
}
