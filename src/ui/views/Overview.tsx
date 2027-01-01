import { localToday } from "../../core/dates.ts";
import { STATUSES, type Status, isDue } from "../../core/lifecycle.ts";
import { Muted } from "../components/Small.tsx";
import type { Row } from "../lib/api.ts";

/** How many sites are in each state, for each person and kind of site. */
export function Overview({ rows }: { rows: Row[] }) {
  if (rows.length === 0) {
    return <Muted>Nothing tracked yet. Run “bun run cli seed person-01” to start.</Muted>;
  }
  const today = localToday();
  const clear = rows.filter((row) => row.status === "clear").length;
  const due = rows.filter((row) => isDue(row, today)).length;
  const groups = Map.groupBy(rows, (row) => `${row.person_id} ${row.category}`);

  return (
    <div className="space-y-6">
      <div>
        <p className="mb-2 flex justify-between text-sm text-zinc-300">
          <span>
            {clear} of {rows.length} listings gone
          </span>
          <span>{due} need another look</span>
        </p>
        <progress className="block h-2 w-full" value={clear} max={rows.length} />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-800 text-left text-zinc-400">
              <th className="py-2 pr-4 font-medium">person</th>
              <th className="py-2 pr-4 font-medium">kind of site</th>
              {STATUSES.map((status) => (
                <th key={status} className="py-2 pl-4 text-right font-medium">
                  {status}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...groups].map(([key, group]) => (
              <tr key={key} className="border-b border-zinc-900">
                <td className="py-2 pr-4">{group[0]?.person_id}</td>
                <td className="py-2 pr-4 text-zinc-400">{group[0]?.category}</td>
                {STATUSES.map((status) => (
                  <Count key={status} value={count(group, status)} />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const count = (rows: Row[], status: Status) => rows.filter((row) => row.status === status).length;

const Count = ({ value }: { value: number }) => (
  <td className={`py-2 pl-4 text-right tabular-nums ${value ? "" : "text-zinc-600"}`}>{value}</td>
);
