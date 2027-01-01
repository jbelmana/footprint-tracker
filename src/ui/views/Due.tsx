import { localToday } from "../../core/dates.ts";
import { isDue } from "../../core/lifecycle.ts";
import { Muted, Site, Title } from "../components/Small.tsx";
import { StatusBadge } from "../components/StatusBadge.tsx";
import type { Row } from "../lib/api.ts";

export function Due({ rows }: { rows: Row[] }) {
  const today = localToday();
  const dated = rows
    .filter((row) => row.recheck_due && row.status !== "clear")
    .sort((a, b) => a.recheck_due.localeCompare(b.recheck_due));
  return (
    <div className="space-y-8">
      <List title="Look at these now" rows={dated.filter((row) => isDue(row, today))} />
      <List title="Later" rows={dated.filter((row) => !isDue(row, today))} />
    </div>
  );
}

function List({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <section>
      <Title>
        {title} ({rows.length})
      </Title>
      {rows.length === 0 && <Muted>None.</Muted>}
      <ul>
        {rows.map((row) => (
          <li
            key={`${row.person_id} ${row.site}`}
            className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-zinc-900 py-2 text-sm"
          >
            <span className="tabular-nums text-zinc-400">{row.recheck_due}</span>
            <span className="text-zinc-400">{row.person_id}</span>
            <span className="grow">
              <Site row={row} />
            </span>
            <StatusBadge status={row.status} />
          </li>
        ))}
      </ul>
    </section>
  );
}
