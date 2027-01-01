// The same tracker from a terminal.
import { parseArgs } from "node:util";
import { listBrokers, searchUrl } from "./core/brokers.ts";
import { localToday } from "./core/dates.ts";
import { DamagedFile, InvalidChange, NotFound } from "./core/errors.ts";
import { isDue, type Row, STATUSES } from "./core/lifecycle.ts";
import { findPerson } from "./core/people.ts";
import { addRow, listRows, recheckRow, seedRows, updateRow } from "./core/tracker.ts";
import { lockVault, openVault } from "./core/vault.ts";

const USAGE = `bun run cli <command>

  links <person>                       search and opt-out links to click through
  seed <person>                        add a row for every known site
  add <person> <site> [--category c]   add one row
  update <person> <site> [--status s] [--url u] [--notes n]
  recheck <person> <site> clean|relisted
  list [person]
  due                                  rows that need another look`;

const vault = openVault();
const OPTIONS = {
  category: { type: "string", default: "other" },
  status: { type: "string" },
  url: { type: "string" },
  notes: { type: "string" },
} as const;

try {
  lockVault(vault);
  console.log(run());
} catch (error) {
  const expected = [InvalidChange, NotFound, DamagedFile].some((kind) => error instanceof kind);
  const badOption = (error as { code?: string }).code?.startsWith("ERR_PARSE_ARGS");
  if (!expected && !badOption) throw error;
  console.error((error as Error).message);
  process.exit(1);
}

function run(): string {
  const { positionals, values } = parseArgs({ allowPositionals: true, options: OPTIONS });
  const [command, person = "", site = "", result] = positionals;
  switch (command) {
    case "links":
      return links(person);
    case "seed":
      needPerson(person);
      return `added ${seedRows(vault, person)} rows`;
    case "add":
      needPerson(person);
      if (!site) throw new InvalidChange(USAGE);
      return show([addRow(vault, person, site, values.category)]);
    case "update": {
      const status = STATUSES.find((known) => known === values.status);
      if (values.status && !status) throw new InvalidChange(`use one of ${STATUSES.join(", ")}`);
      const { url, notes } = values;
      return show([updateRow(vault, person, site, { status, url, notes })]);
    }
    case "recheck":
      if (result !== "clean" && result !== "relisted") throw new InvalidChange(USAGE);
      return show([recheckRow(vault, person, site, result)]);
    case "list":
      return show(listRows(vault, person));
    case "due":
      return show(listRows(vault).filter((row) => isDue(row, localToday())));
    case undefined:
      return USAGE;
    default:
      throw new InvalidChange(USAGE);
  }
}

function needPerson(id: string) {
  const person = findPerson(vault, id);
  if (!person) throw new NotFound(`there is no ${vault.people}/${id}.json`);
  return person;
}

function links(id: string): string {
  const person = needPerson(id);
  return listBrokers()
    .map((broker) => {
      const search = searchUrl(broker, person) || "no search page";
      return `${broker.name} (${broker.category})\n  search   ${search}\n  opt out  ${broker.optout_url}`;
    })
    .join("\n");
}

function show(rows: Row[]): string {
  if (rows.length === 0) return "nothing to show";
  return rows
    .map((row) => [row.person_id, row.site, row.status, row.recheck_due || "-", row.url].join("  "))
    .join("\n");
}
