// The people being looked after, one JSON file each.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Vault } from "./vault.ts";

export interface Address {
  line: string;
  city: string;
  state: string;
  zip: string;
  from: string;
  to: string | null;
  current: boolean;
}

export interface Person {
  id: string;
  role: string;
  legal_name: { first: string; middle?: string; last: string };
  emails: string[];
  phones: string[];
  addresses: Address[];
  usernames: string[];
  relatives: string[];
  notes: string;
}

/** Everyone we can read, and the names of the files we can't. */
export function readPeople(vault: Vault): { people: Person[]; unreadable: string[] } {
  const people: Person[] = [];
  const unreadable: string[] = [];
  if (!existsSync(vault.people)) return { people, unreadable };
  for (const file of readdirSync(vault.people).sort()) {
    if (!file.endsWith(".json")) continue;
    const person = readPerson(readFileSync(join(vault.people, file), "utf8"));
    if (person && file === `${person.id}.json`) people.push(person);
    else unreadable.push(file);
  }
  return { people, unreadable };
}

/** One broken file shouldn't hide everybody else. */
export function listPeople(vault: Vault): Person[] {
  const { people, unreadable } = readPeople(vault);
  for (const file of unreadable) {
    console.error(`skipped ${file}. Compare it with example/people/person-01.json`);
  }
  return people;
}

/**
 * Fill in what was left out, so a half-finished file still shows. Something of the wrong kind,
 * such as one email without a list around it, makes the file unreadable. Skipping it quietly
 * would mean the check before a commit never looks for it.
 */
function readPerson(text: string): Person | undefined {
  let data: Partial<Person> | null;
  try {
    data = JSON.parse(text);
  } catch {
    return undefined;
  }
  const { id, legal_name, role = "", notes = "" } = data ?? {};
  const { emails = [], phones = [], addresses = [], usernames = [], relatives = [] } = data ?? {};
  const lists = [emails, phones, usernames, relatives];
  if (![id, legal_name?.first, legal_name?.last].every((value) => isText(value) && value)) {
    return undefined;
  }
  if (!lists.every((list) => Array.isArray(list) && list.every(isText))) return undefined;
  if (!Array.isArray(addresses) || !addresses.every((address) => isText(address?.line))) {
    return undefined;
  }
  return { ...(data as Person), role, notes, emails, phones, addresses, usernames, relatives };
}

const isText = (value: unknown) => typeof value === "string";

export function findPerson(vault: Vault, id: string): Person | undefined {
  return listPeople(vault).find((person) => person.id === id);
}
