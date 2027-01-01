// Finds personal details in text that is about to go into git.
import type { Person } from "./people.ts";

const MAILBOXES = "gmail|hotmail|yahoo|outlook|icloud|aol|live|msn|me|proton|protonmail|comcast|att";
const STREETS =
  "St|Street|Ave|Avenue|Ct|Court|Dr|Drive|Rd|Road|Ln|Lane|Blvd|Boulevard|Ter|Terrace|Way|Trail|Pl|Place|Cir|Circle";

// Every repeat has an upper limit, so one very long line can't make these slow.
const PATTERNS: readonly [name: string, pattern: RegExp][] = [
  ["a phone number", /(?<!\d)(?:\(\d{3}\) ?|\d{3}[ .-])\d{3}[ .-]\d{4}(?!\d)/g],
  ["a Social Security number", /(?<!\d)\d{3}-\d{2}-\d{4}(?!\d)/g],
  ["a personal email", new RegExp(`(?<![\\w.+-])[\\w.+-]{1,64}@(?:${MAILBOXES})\\.\\w{2,10}`, "gi")],
  [
    "a street address",
    new RegExp(`(?<!\\d)\\d{2,5} (?:[\\w.]{1,30} ){1,4}(?:${STREETS})\\b`, "g"),
  ],
];

/** Describe what was found. The findings never repeat the detail itself, only its kind. */
export function findPersonal(text: string, people: readonly Person[]): string[] {
  const findings = PATTERNS.filter(([, pattern]) =>
    (text.match(pattern) ?? []).some((match) => !isFictional(match)),
  ).map(([name]) => name);

  for (const person of people) {
    if (knownDetails(person).some((detail) => detail.test(text))) {
      findings.push(`a detail of ${person.id}`);
    }
  }
  return findings;
}

/** Names either way round, and phone numbers however they are spaced. */
function knownDetails({ legal_name, emails, phones, addresses, usernames }: Person): RegExp[] {
  const [first, last] = [exactly(legal_name.first), exactly(legal_name.last)];
  const names = [`${first}${GAP}(?:[\\p{L}\\d]{1,30}${GAP})?${last}`, `${last}${GAP}${first}`];
  const numbers = phones
    .map((phone) => phone.replace(/\D/g, "").slice(-10))
    .filter((digits) => digits.length === 10)
    .map((digits) => `(?:1(?:%20|\\D{0,2}))?${[...digits].join("(?:%20|\\D{0,2})")}`);
  const words = [...emails, ...addresses.map((address) => address.line), ...usernames]
    .filter((word) => word.trim().length >= SHORTEST)
    .map(exactly);
  return [...names, ...numbers, ...words].map(
    (pattern) => new RegExp(`(?<![\\p{L}\\d])(?:${pattern})(?![\\p{L}\\d])`, "iu"),
  );
}

/** Anything shorter, such as the username "al", would match ordinary text all day. */
const SHORTEST = 4;

/** What can stand between two words, in a sentence, a file name or a link. */
const GAP = "(?:%20|[\\W_]){1,3}";

const exactly = (text: string) =>
  text
    .trim()
    .replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&")
    .replace("@", "(?:@|%40)")
    .replace(/\s+/g, GAP);

/** 555-01xx numbers are set aside for made-up examples. */
function isFictional(match: string): boolean {
  return /555[ .-]01\d\d$/.test(match);
}
