// The rules for one listing on one site. Nothing here reads a file or a clock, so the
// browser, the server and the command line all use this same copy.

import { addDays } from "./dates.ts";
import { InvalidChange } from "./errors.ts";

export const STATUSES = ["found", "submitted", "confirmed", "relisted", "clear"] as const;
export type Status = (typeof STATUSES)[number];
export type RecheckResult = "clean" | "relisted";

/** How many clean rechecks in a row it takes before a listing counts as gone. */
export const CLEAN_RECHECKS_NEEDED = 2;

/**
 * Where a row may go next by hand. "confirmed" has no way to "clear" here, because that
 * step has to be earned with rechecks. Sites often put a listing back after a few months.
 */
export const NEXT: Record<Status, readonly Status[]> = {
  found: ["submitted", "clear"],
  submitted: ["submitted", "confirmed", "relisted"],
  confirmed: ["relisted"],
  relisted: ["submitted"],
  clear: ["relisted"],
};

/** The number of clean rechecks a row can have. The last one turns "confirmed" into "clear". */
export function countsFor(status: Status): number[] {
  const most = status === "clear" ? CLEAN_RECHECKS_NEEDED : CLEAN_RECHECKS_NEEDED - 1;
  return Array.from({ length: most + 1 }, (_, count) => count);
}

export interface Row {
  person_id: string;
  site: string;
  category: string;
  url: string;
  status: Status;
  submitted_on: string;
  confirmed_on: string;
  recheck_due: string;
  clean_rechecks: number;
  last_rechecked_on: string;
  notes: string;
}

export function move(row: Row, to: Status, today: string, recheckDays: number): Row {
  if (!NEXT[row.status].includes(to)) {
    throw new InvalidChange(`${row.site} can't go from ${row.status} to ${to}`);
  }
  switch (to) {
    case "submitted":
      return { ...row, status: to, submitted_on: today, recheck_due: addDays(today, recheckDays) };
    case "confirmed":
      return {
        ...row,
        status: to,
        confirmed_on: today,
        recheck_due: addDays(today, recheckDays),
        clean_rechecks: 0,
      };
    case "relisted":
      return { ...row, status: to, recheck_due: today, clean_rechecks: 0 };
    case "clear":
      return { ...row, status: to, recheck_due: "" };
    case "found":
      throw new InvalidChange("a row only starts as found");
  }
}

/** Record a second look at a confirmed removal. Looking early is noted but doesn't count. */
export function recheck(
  row: Row,
  result: RecheckResult,
  today: string,
  recheckDays: number,
): Row {
  if (row.status !== "confirmed") {
    throw new InvalidChange(`only a confirmed row can be rechecked, ${row.site} is ${row.status}`);
  }
  const looked = { ...row, last_rechecked_on: today };
  if (result === "relisted") return move(looked, "relisted", today, recheckDays);
  if (!isDue(row, today)) return looked;

  const clean_rechecks = row.clean_rechecks + 1;
  return clean_rechecks >= CLEAN_RECHECKS_NEEDED
    ? { ...looked, clean_rechecks, status: "clear", recheck_due: "" }
    : { ...looked, clean_rechecks, recheck_due: addDays(today, recheckDays) };
}

export function isDue(row: Row, today: string): boolean {
  return row.status !== "clear" && row.recheck_due !== "" && row.recheck_due <= today;
}
