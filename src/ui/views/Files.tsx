import { useEffect, useState } from "react";
import { Markdown } from "../components/Markdown.tsx";
import { Button, Muted, Problem, Title } from "../components/Small.tsx";
import { evidenceUrl, getEvidence, getReport, getReports } from "../lib/api.ts";
import { useLoad } from "../lib/useLoad.ts";

/** Written reports, and screenshots of the listings that were found. */
export function Files() {
  const reports = useLoad(getReports);
  const evidence = useLoad(getEvidence);
  const [open, setOpen] = useState<string>();
  const shown = open ?? reports.data?.[0];

  const error = reports.error ?? evidence.error;
  if (error) return <Problem>{error}</Problem>;
  if (!reports.data || !evidence.data) return <Muted>Loading.</Muted>;
  return (
    <div className="space-y-8">
      <section>
        <Title>Reports</Title>
        {reports.data.length === 0 && <Muted>None yet.</Muted>}
        <div className="mb-3 flex flex-wrap gap-1">
          {reports.data.map((file) => (
            <Button key={file} disabled={file === shown} onClick={() => setOpen(file)}>
              {file.replace(/\.md$/, "")}
            </Button>
          ))}
        </div>
        {shown && <Report key={shown} file={shown} />}
      </section>
      <section>
        <Title>Screenshots</Title>
        {evidence.data.length === 0 && <Muted>None yet.</Muted>}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {evidence.data.map(({ file, site, date }) => (
            <a key={file} href={evidenceUrl(file)} target="_blank" rel="noreferrer">
              <img
                src={evidenceUrl(file)}
                alt={`The ${site} listing on ${date}`}
                className="h-40 w-full rounded border border-zinc-800 object-cover object-top"
              />
              <span className="text-xs text-zinc-400">
                {site}, {date}
              </span>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}

function Report({ file }: { file: string }) {
  const [text, setText] = useState<string>();
  const [error, setError] = useState<string>();
  useEffect(() => {
    getReport(file).then(setText, (problem: Error) => setError(problem.message));
  }, [file]);
  if (error) return <Problem>{error}</Problem>;
  return text === undefined ? <Muted>Loading.</Muted> : <Markdown source={text} />;
}
