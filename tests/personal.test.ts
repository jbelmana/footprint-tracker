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
])("finds %s", (name, text) => {
  expect(findPersonal(text, [])).toEqual([name]);
});

test("leaves ordinary text and made-up examples alone", () => {
  for (const text of ["305-555-0142", "nell@example.com", "2026-06-15", "1234567890", "in 90 days"]) {
    expect(findPersonal(text, [])).toEqual([]);
  }
});

test("finds a detail of someone in the vault without repeating it", () => {
  expect(findPersonal("moved to 4 sample row", [person])).toEqual(["a detail of person-01"]);
});
