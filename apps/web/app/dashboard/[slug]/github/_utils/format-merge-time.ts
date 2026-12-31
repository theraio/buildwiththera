/**
 * Formats a time to merge for a tile: hours up to two days, days after that.
 *
 * @param hours - The duration in hours, or `null` when no PR was merged.
 * @returns `text` is the short form shown (`"6.5 h"`, `"3.2 d"`, `"—"` for none); `label` spells it
 *   out for screen readers (`"6.5 hours"`, `"3.2 days"`, `"None"`).
 */
export function formatMergeTime(hours: number | null): {
  text: string;
  label: string;
} {
  if (hours === null) return { text: "—", label: "None" };
  if (hours < 1) return { text: "<1 h", label: "Less than 1 hour" };
  if (hours < 48) {
    const value = Number(hours.toFixed(1));
    return {
      text: `${value} h`,
      label: `${value} ${value === 1 ? "hour" : "hours"}`,
    };
  }
  const value = Number((hours / 24).toFixed(1));
  return {
    text: `${value} d`,
    label: `${value} ${value === 1 ? "day" : "days"}`,
  };
}
