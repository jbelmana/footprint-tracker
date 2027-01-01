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

export function listPeople(vault: Vault): Person[] {
  if (!existsSync(vault.people)) return [];
  return readdirSync(vault.people)
    .filter((file) => /^person-\d+\.json$/.test(file))
    .sort()
    .flatMap((file) => {
      try {
        return [JSON.parse(readFileSync(join(vault.people, file), "utf8")) as Person];
      } catch {
        // One broken file shouldn't hide everybody else. The message names the file and
        // leaves out the parser's text, which can quote what is inside it.
        console.error(`skipped ${file}, it isn't valid JSON`);
        return [];
      }
    });
}

export function findPerson(vault: Vault, id: string): Person | undefined {
  return listPeople(vault).find((person) => person.id === id);
}
