import DOMPurify from "dompurify";
import { marked } from "marked";
import { useMemo } from "react";

/** Reports quote text copied from broker pages, so the HTML is cleaned before it is shown. */
export function Markdown({ source }: { source: string }) {
  const html = useMemo(
    () => DOMPurify.sanitize(marked.parse(source, { async: false })),
    [source],
  );
  return <div className="md-body" dangerouslySetInnerHTML={{ __html: html }} />;
}
