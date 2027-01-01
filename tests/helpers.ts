import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Row } from "../src/core/lifecycle.ts";
import { openVault, type Vault } from "../src/core/vault.ts";

export const TODAY = "2026-06-15";

export function emptyVault(): Vault {
  const vault = openVault(mkdtempSync(join(tmpdir(), "footprint-test-")));
  for (const folder of [vault.people, vault.reports, vault.evidence]) mkdirSync(folder);
  return vault;
}

export function row(values: Partial<Row> = {}): Row {
  return {
    person_id: "person-01",
    site: "spokeo",
    category: "people-search",
    url: "",
    status: "found",
    submitted_on: "",
    confirmed_on: "",
    recheck_due: "",
    clean_rechecks: 0,
    last_rechecked_on: "",
    notes: "",
    ...values,
  };
}

export const person = {
  id: "person-01",
  role: "self",
  legal_name: { first: "Ana María", last: "O'Example" },
  emails: ["ana@example.com"],
  phones: [],
  addresses: [
    { line: "4 Sample Row", city: "St. Paul", state: "MN", zip: "0", from: "2020", to: null, current: true },
  ],
  usernames: [],
  relatives: [],
  notes: "",
};

export function savePerson(vault: Vault): void {
  writeFileSync(join(vault.people, "person-01.json"), JSON.stringify(person));
}
