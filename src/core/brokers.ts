// The sites we know about, with their search links and opt-out pages.
import { readFileSync } from "node:fs";
import { BROKERS_FILE } from "./vault.ts";
import type { Person } from "./people.ts";

export interface Broker {
  id: string;
  name: string;
  /** A link with {first}, {last}, {city} and {state} in it. Empty if there is no search page. */
  search_url_pattern: string;
  optout_url: string;
  method: "form" | "email" | "phone" | "account";
  difficulty: "easy" | "medium" | "hard";
  recheck_days: number;
  category: "wholesale" | "people-search" | "facial" | "registry";
  notes: string;
}

const DEFAULT_RECHECK_DAYS = 90;
const BROKERS: readonly Broker[] = JSON.parse(readFileSync(BROKERS_FILE, "utf8")).brokers;

export function listBrokers(): readonly Broker[] {
  return BROKERS;
}

export function recheckDays(site: string): number {
  return BROKERS.find((broker) => broker.id === site)?.recheck_days ?? DEFAULT_RECHECK_DAYS;
}

/** The page where this person would show up. Nothing here opens it, a person clicks it. */
export function searchUrl(broker: Broker, person: Person): string {
  const home = person.addresses.find((address) => address.current);
  const values: Record<string, string> = {
    first: person.legal_name.first,
    last: person.legal_name.last,
    city: home?.city ?? "",
    state: home?.state ?? "",
  };
  return broker.search_url_pattern.replace(/\{(first|last|city|state)\}/g, (_, key: string) =>
    encodeURIComponent(values[key] ?? ""),
  );
}
