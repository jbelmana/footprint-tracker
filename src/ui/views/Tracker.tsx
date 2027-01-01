import { useState } from "react";
import { CLEAN_RECHECKS_NEEDED, NEXT } from "../../core/lifecycle.ts";
import { Button, Muted, Problem, Site } from "../components/Small.tsx";
import { StatusBadge } from "../components/StatusBadge.tsx";
import { moveRow, recheckRow, type Row } from "../lib/api.ts";

const LABELS = { submitted: "sent", confirmed: "removed", relisted: "came back", clear: "not listed" };
/** On a phone these two move under the site's name, so the buttons stay on the screen. */
const WIDE_ONLY = "hidden whitespace-nowrap py-2 pr-4 sm:table-cell";

export function Tracker({ rows, onChange }: { rows: Row[]; onChange: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  // Load the rows again even after an error. The likely cause is that something else, such
  // as the command line, changed the row first.
  async function save(write: () => Promise<Row>) {
    setBusy(true);
    setProblem(undefined);
    try {
      await write();
    } catch (error) {
      setProblem((error as Error).message);
    }
    await onChange();
    setBusy(false);
  }

  function actions(row: Row) {
    if (row.status === "confirmed") {
      const done = `${row.clean_rechecks} of ${CLEAN_RECHECKS_NEEDED}`;
      return [
        { name: `still gone (${done})`, run: () => recheckRow(row, "clean") },
        { name: LABELS.relisted, run: () => recheckRow(row, "relisted") },
      ];
    }
    return NEXT[row.status]
      .filter((status) => status !== row.status && status !== "found")
      .map((status) => ({
        name: LABELS[status as keyof typeof LABELS],
        run: () => moveRow(row, status),
      }));
  }

  if (rows.length === 0) return <Muted>Nothing tracked yet.</Muted>;
  return (
    <div className="space-y-3">
      {problem && <Problem>{problem}</Problem>}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-800 text-left text-zinc-400">
              <th className={`font-medium ${WIDE_ONLY}`}>person</th>
              <th className="py-2 pr-4 font-medium">site</th>
              <th className="py-2 pr-4 font-medium">status</th>
              <th className={`font-medium ${WIDE_ONLY}`}>look again</th>
              <th className="py-2 font-medium">what happened</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.person_id} ${row.site}`} className="border-b border-zinc-900">
                <td className={`text-zinc-400 ${WIDE_ONLY}`}>{row.person_id}</td>
                <td className="py-2 pr-4">
                  <Site row={row} />
                  <p className="text-xs text-zinc-400 sm:hidden">
                    {row.person_id} {row.recheck_due}
                  </p>
                  {row.notes && <p className="text-xs text-zinc-400">{row.notes}</p>}
                </td>
                <td className="py-2 pr-4">
                  <StatusBadge status={row.status} />
                </td>
                <td className={`tabular-nums text-zinc-400 ${WIDE_ONLY}`}>
                  {row.recheck_due || "–"}
                </td>
                <td className="py-2">
                  <div className="flex flex-col items-start gap-1 sm:flex-row">
                    {actions(row).map(({ name, run }) => (
                      <Button
                        key={name}
                        disabled={busy}
                        label={`${row.site}: ${name}`}
                        onClick={() => save(run)}
                      >
                        {name}
                      </Button>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
