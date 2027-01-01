import DOMPurify from "dompurify";
import { marked } from "marked";
import { useMemo } from "react";

// Scripts are always removed. These could still restyle the page or send a form elsewhere.
const CLEAN = { FORBID_TAGS: ["style", "form", "input", "button"], FORBID_ATTR: ["style"] };

/** Reports quote text copied from broker pages, so the HTML is cleaned before it is shown. */
export function Markdown({ source }: { source: string }) {
  const html = useMemo(
    () => DOMPurify.sanitize(marked.parse(source, { async: false }), CLEAN),
    [source],
  );
  return <div className="md-body" dangerouslySetInnerHTML={{ __html: html }} />;
}
