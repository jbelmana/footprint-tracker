import { expect, test } from "bun:test";
import { findPersonal } from "../src/core/personal.ts";
import { person } from "./helpers.ts";

// Joined here so this file doesn't set off the check it is testing.
const join = (...parts: string[]) => parts.join("");

test.each([
  ["a phone number", join("call (212) 867", "-5309")],
  ["a Social Security number", join("078-05", "-1120")],
  ["a personal email", join("write to someone@gma", "il.com")],
  ["a street address", join("at 1600 Sample ", "Avenue")],
  ["a street address", join("at 22 N. Old Sample ", "Trail")],
  ["a phone number", join("call (212)867", "-5309")],
])("finds %s", (name, text) => {
  expect(findPersonal(text, [])).toEqual([name]);
});

test("leaves ordinary text and made-up examples alone", () => {
  for (const text of ["614-555-0142", "nell@example.com", "2026-06-15", "1234567890", "in 90 days"]) {
    expect(findPersonal(text, [])).toEqual([]);
  }
});

test("finds a detail of someone in the vault without repeating it", () => {
  expect(findPersonal("moved to 4 sample row", [person])).toEqual(["a detail of person-01"]);
});

test.each([
  "Ana María O'Example",
  "O'Example, Ana María",
  "Ana María Q. O'Example",
  "name=Ana%20María%20O'Example",
  "notes/ana_maría_o'example.md",
  "4  Sample Row",
  "+1 614 555 0199",
  "+16145550199",
  "tel:+1%20614%20555%200199",
  "Ana María Inés O'Example",
  "mailto:ana%40example.com",
])(
  "finds %s however it is written",
  (text) => {
    const known = { ...person, phones: ["(614) 555-0199"] };
    expect(findPersonal(text, [known])).toEqual(["a detail of person-01"]);
  },
);

test("a short username doesn't match ordinary words", () => {
  expect(findPersonal("et al. said so", [{ ...person, usernames: ["al", ""] }])).toEqual([]);
});

test("one very long line doesn't hang the commit", () => {
  const started = performance.now();
  for (const piece of ["a", "a.", "1", "12 ", "a@"]) findPersonal(piece.repeat(80_000 / piece.length), [person]);
  expect(performance.now() - started).toBeLessThan(3000);
});
