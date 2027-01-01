import type { Status } from "../lib/api.ts";

const STYLES: Record<Status, string> = {
  found: "bg-red-500/15 text-red-300 ring-red-500/30",
  submitted: "bg-amber-500/15 text-amber-300 ring-amber-500/30",
  confirmed: "bg-sky-500/15 text-sky-300 ring-sky-500/30",
  relisted: "bg-fuchsia-500/15 text-fuchsia-300 ring-fuchsia-500/30",
  clear: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${STYLES[status]}`}
    >
      {status}
    </span>
  );
}
