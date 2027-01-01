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
    console.error(`skipped ${file}. It needs valid JSON, a full legal_name and an id like its name`);
  }
  return people;
}

/** Fill in what was left out, so a half-finished file still shows. */
function readPerson(text: string): Person | undefined {
  let data: Partial<Person>;
  try {
    data = JSON.parse(text);
  } catch {
    return undefined;
  }
  const name = data?.legal_name;
  if (!data?.id || !name?.first || !name.last) return undefined;
  return {
    id: data.id,
    role: data.role ?? "",
    legal_name: name,
    emails: data.emails ?? [],
    phones: data.phones ?? [],
    addresses: data.addresses ?? [],
    usernames: data.usernames ?? [],
    relatives: data.relatives ?? [],
    notes: data.notes ?? "",
  };
}

export function findPerson(vault: Vault, id: string): Person | undefined {
  return listPeople(vault).find((person) => person.id === id);
}
