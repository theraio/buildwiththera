import { ConditionalContainer } from "~/components/ui";
import { FOCUS_RING } from "~/utils/focus-ring";
import { isHttpUrl } from "../../../_utils/is-http-url";
import type { LeadSourcesProps } from "./types";

export default function LeadSources({ sources }: LeadSourcesProps) {
  const links = sources.filter((source) => isHttpUrl(source.url));

  return (
    <ConditionalContainer conditional={links.length > 0}>
      <section className="flex flex-col gap-1.5">
        <h2 className="text-sm font-semibold text-foreground">Sources</h2>
        <ul className="flex flex-col gap-1">
          {links.map((source) => (
            <li key={source.url} className="text-sm">
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`rounded-sm break-words text-foreground underline underline-offset-4 ${FOCUS_RING}`}
              >
                {source.label}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </ConditionalContainer>
  );
}
