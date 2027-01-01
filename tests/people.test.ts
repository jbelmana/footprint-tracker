import { expect, test } from "bun:test";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { readPeople } from "../src/core/people.ts";
import { emptyVault, savePerson } from "./helpers.ts";

test("a half-finished file still shows, and a broken one is named", () => {
  const vault = emptyVault();
  savePerson(vault);
  const save = (file: string, text: string) => writeFileSync(join(vault.people, file), text);
  save("person-02.json", '{"id":"person-02","legal_name":{"first":"Nell","last":"Example"}}');
  save("person-03.json", "{");
  save("person-04.json", '{"id":"person-01","legal_name":{"first":"Nell","last":"Example"}}');
  const { people, unreadable } = readPeople(vault);
  expect(people.map(({ id }) => id)).toEqual(["person-01", "person-02"]);
  expect(people[1]?.addresses).toEqual([]);
  expect(unreadable).toEqual(["person-03.json", "person-04.json"]);
});

test.each([
  ['"emails": "nell@example.com"'],
  ['"phones": [6145550142]'],
  ['"addresses": [{}]'],
  ['"usernames": null'],
  ['"role": {}'],
  ['"notes": []'],
  ['"addresses": [{ "line": "4 Sample Row", "city": {} }]'],
])("a detail of the wrong kind is reported, not skipped: %s", (detail) => {
  const vault = emptyVault();
  const text = `{"id":"person-02","legal_name":{"first":"Nell","last":"Example"},${detail}}`;
  writeFileSync(join(vault.people, "person-02.json"), text);
  expect(readPeople(vault)).toEqual({ people: [], unreadable: ["person-02.json"] });
});

test("a file in an older encoding is reported, because its names would be misread", () => {
  const vault = emptyVault();
  const text = '{"id":"person-02","legal_name":{"first":"Ren\u00e9e","last":"Example"}}';
  writeFileSync(join(vault.people, "person-02.json"), Buffer.from(text, "latin1"));
  expect(readPeople(vault).unreadable).toEqual(["person-02.json"]);
});
