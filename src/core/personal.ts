// Finds personal details in text that is about to go into git.
import type { Person } from "./people.ts";

const PATTERNS: readonly [name: string, pattern: RegExp][] = [
  ["a phone number", /(?<!\d)\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}(?!\d)/g],
  ["a Social Security number", /(?<!\d)\d{3}-\d{2}-\d{4}(?!\d)/g],
  ["a personal email", /[\w.+-]+@(?:gmail|hotmail|yahoo|outlook|icloud|aol|live|msn|me|proton)\.\w+/gi],
  [
    "a street address",
    /(?<!\d)\d{2,5} (?:[NSEW]{1,2} )?\w+ (?:St|Street|Ave|Avenue|Ct|Court|Dr|Drive|Rd|Road|Ln|Lane|Blvd|Ter|Terrace)\b/g,
  ],
];

/** Describe what was found. The findings never repeat the detail itself, only its kind. */
export function findPersonal(text: string, people: readonly Person[]): string[] {
  const findings = PATTERNS.filter(([, pattern]) =>
    (text.match(pattern) ?? []).some((match) => !isFictional(match)),
  ).map(([name]) => name);

  const lowered = text.toLowerCase();
  for (const person of people) {
    if (knownDetails(person).some((detail) => lowered.includes(detail.toLowerCase()))) {
      findings.push(`a detail of ${person.id}`);
    }
  }
  return findings;
}

function knownDetails({ legal_name, emails, phones, addresses, usernames }: Person): string[] {
  const name = `${legal_name.first} ${legal_name.last}`;
  const streets = addresses.map((address) => address.line);
  return [name, ...emails, ...phones, ...streets, ...usernames].filter((detail) => detail !== "");
}

/** 555-01xx numbers are set aside for made-up examples. */
function isFictional(match: string): boolean {
  return /555[ .-]01\d\d$/.test(match);
}
