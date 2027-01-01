// Reads and writes tracker.csv. The rules for what may change are in lifecycle.ts.
import { existsSync, mkdirSync } from "node:fs";
import { listBrokers, recheckDays } from "./brokers.ts";
import { formatCsv, parseCsv } from "./csv.ts";
import { isDate, localToday } from "./dates.ts";
import { DamagedFile, InvalidChange, NotFound, Stale } from "./errors.ts";
import * as lifecycle from "./lifecycle.ts";
import { type RecheckResult, type Row, STATUSES, type Status } from "./lifecycle.ts";
import { readText, replaceFile, type Vault } from "./vault.ts";

const COLUMNS = [
  "person_id",
  "site",
  "category",
  "url",
  "status",
  "submitted_on",
  "confirmed_on",
  "recheck_due",
  "clean_rechecks",
  "last_rechecked_on",
  "notes",
] as const satisfies readonly (keyof Row)[];

const DATES = ["submitted_on", "confirmed_on", "recheck_due", "last_rechecked_on"] as const;

export interface Change {
  status?: Status;
  url?: string;
  notes?: string;
}

export function listRows(vault: Vault, personId?: string): Row[] {
  const rows = readRows(vault);
  return personId ? rows.filter((row) => row.person_id === personId) : rows;
}

export function addRow(vault: Vault, personId: string, site: string, category: string): Row {
  if (!site.trim()) throw new InvalidChange("a row needs a site");
  const rows = readRows(vault);
  if (rows.some((row) => row.person_id === personId && row.site === site)) {
    throw new InvalidChange(`${personId} already has a row for ${site}`);
  }
  const row = newRow(personId, site, category);
  writeRows(vault, [...rows, row]);
  return row;
}

/** Add a "found" row for every known site this person has no row for yet. */
export function seedRows(vault: Vault, personId: string): number {
  const rows = readRows(vault);
  const have = new Set(rows.filter((row) => row.person_id === personId).map((row) => row.site));
  const added = listBrokers()
    .filter((broker) => !have.has(broker.id))
    .map((broker) => newRow(personId, broker.id, broker.category));
  writeRows(vault, [...rows, ...added]);
  return added.length;
}

/** `seen` is the status the caller last saw. If the row has moved since, nothing is written. */
export function updateRow(
  vault: Vault,
  personId: string,
  site: string,
  change: Change,
  seen?: Status,
  today = localToday(),
): Row {
  return changeRow(vault, personId, site, (row) => {
    if (seen !== undefined && seen !== row.status) {
      throw new Stale(`${site} is now ${row.status}, you last saw ${seen}`);
    }
    const moved = change.status
      ? lifecycle.move(row, change.status, today, recheckDays(site))
      : row;
    return {
      ...moved,
      url: change.url === undefined ? moved.url : webLink(change.url),
      notes: change.notes ?? moved.notes,
    };
  });
}

/** `seen` is the number of clean rechecks the caller last saw. */
export function recheckRow(
  vault: Vault,
  personId: string,
  site: string,
  result: RecheckResult,
  seen?: number,
  today = localToday(),
): Row {
  return changeRow(vault, personId, site, (row) => {
    if (seen !== undefined && seen !== row.clean_rechecks) {
      throw new Stale(`${site} has ${row.clean_rechecks} clean rechecks, you last saw ${seen}`);
    }
    return lifecycle.recheck(row, result, today, recheckDays(site));
  });
}

/** Mark sites as submitted if they are still only found. Safe to run again. */
export function submitFound(
  vault: Vault,
  personId: string,
  sites: readonly string[],
  today = localToday(),
): { submitted: string[]; missing: string[] } {
  const rows = readRows(vault);
  const mine = new Map(rows.filter((row) => row.person_id === personId).map((r) => [r.site, r]));
  const submitted = sites.filter((site) => mine.get(site)?.status === "found");
  if (submitted.length > 0) {
    writeRows(
      vault,
      rows.map((row) =>
        row.person_id === personId && submitted.includes(row.site)
          ? lifecycle.move(row, "submitted", today, recheckDays(row.site))
          : row,
      ),
    );
  }
  return { submitted, missing: sites.filter((site) => !mine.has(site)) };
}

function changeRow(
  vault: Vault,
  personId: string,
  site: string,
  change: (row: Row) => Row,
): Row {
  const rows = readRows(vault);
  const at = rows.findIndex((row) => row.person_id === personId && row.site === site);
  const row = rows[at];
  if (!row) throw new NotFound(`${personId} has no row for ${site}`);
  const changed = change(row);
  writeRows(vault, rows.with(at, changed));
  return changed;
}

/**
 * Every write saves the whole file again, so anything we misread here would be lost. If one
 * cell can't be saved back as it is, stop and leave the file alone.
 */
function readRows(vault: Vault): Row[] {
  if (!existsSync(vault.tracker)) return [];
  const text = readText(vault.tracker).replace(/^\uFEFF/, ""); // Excel adds this mark
  const [header = [], ...lines] = parseCsv(text);
  if (header.length !== COLUMNS.length || COLUMNS.some((name, index) => name !== header[index])) {
    throw new DamagedFile(`the first line of tracker.csv should be ${COLUMNS.join()}`);
  }
  return lines.map((cells, index) => {
    const row = readRow(cells);
    if (!row) throw new DamagedFile(`row ${index + 2} of tracker.csv can't be read, fix it by hand`);
    return row;
  });
}

function readRow(cells: string[]): Row | undefined {
  if (cells.length !== COLUMNS.length) return undefined;
  const text = Object.fromEntries(COLUMNS.map((column, index) => [column, cells[index] ?? ""]));
  const status = STATUSES.find((known) => known === text.status);
  const datesAreFine = DATES.every((column) => text[column] === "" || isDate(text[column] ?? ""));
  if (!status || !text.person_id || !text.site || !datesAreFine) return undefined;
  const clean_rechecks = lifecycle.countsFor(status).find((n) => String(n) === text.clean_rechecks);
  if (clean_rechecks === undefined || !isWebLink(text.url ?? "")) return undefined;
  return { ...(text as unknown as Row), status, clean_rechecks };
}

function writeRows(vault: Vault, rows: readonly Row[]): void {
  mkdirSync(vault.root, { recursive: true });
  const lines = rows.map((row) => COLUMNS.map((column) => String(row[column])));
  replaceFile(vault.tracker, formatCsv([COLUMNS, ...lines]));
}

function newRow(person_id: string, site: string, category: string): Row {
  return {
    person_id,
    site,
    category,
    url: "",
    status: "found",
    submitted_on: "",
    confirmed_on: "",
    recheck_due: "",
    clean_rechecks: 0,
    last_rechecked_on: "",
    notes: "",
  };
}

function webLink(url: string): string {
  if (!isWebLink(url)) {
    throw new InvalidChange("a listing link has to start with http:// or https://");
  }
  return url;
}

/** The page turns this into a link, so a "javascript:" address must never get in. */
function isWebLink(url: string): boolean {
  return url === "" || /^https?:\/\//i.test(url);
}
