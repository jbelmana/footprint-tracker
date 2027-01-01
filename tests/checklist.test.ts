import { beforeEach, expect, test } from "bun:test";
import { readFileSync, writeFileSync } from "node:fs";
import { listItems, setChecked, tickedSites } from "../src/core/checklist.ts";
import type { Vault } from "../src/core/vault.ts";
import { emptyVault } from "./helpers.ts";

const FILE = `# Forms
Some words.
- [ ] Send one <!-- sites: spokeo, radaris -->
- [x] Send two <!-- sites: nuwber -->
`;
let vault: Vault;
beforeEach(() => {
  vault = emptyVault();
  writeFileSync(vault.checklist, FILE);
});

test("items carry their heading and the sites they cover", () => {
  expect(listItems(vault)).toEqual([
    { line: 2, section: "Forms", text: "Send one", checked: false, sites: ["spokeo", "radaris"] },
    { line: 3, section: "Forms", text: "Send two", checked: true, sites: ["nuwber"] },
  ]);
  expect(tickedSites(vault)).toEqual(["nuwber"]);
});

test("ticking a box changes that mark and nothing else", () => {
  setChecked(vault, 2, "Send one", true);
  expect(readFileSync(vault.checklist, "utf8")).toBe(FILE.replace("[ ] Send one", "[x] Send one"));
  setChecked(vault, 2, "Send one", false);
  expect(readFileSync(vault.checklist, "utf8")).toBe(FILE);
});

test("a line that changed since the page loaded is left alone", () => {
  expect(() => setChecked(vault, 3, "Send one", true)).toThrow("the checklist has changed");
  expect(() => setChecked(vault, 1, "Some words.", true)).toThrow("line 2 has no box");
  expect(readFileSync(vault.checklist, "utf8")).toBe(FILE);
});

test("a box can be ticked in a file with Windows line endings", () => {
  const windows = FILE.replaceAll("\n", "\r\n");
  const expected = listItems(vault);
  writeFileSync(vault.checklist, windows);
  expect(listItems(vault)).toEqual(expected);
  const item = expected.find(({ text }) => text === "Send one");
  setChecked(vault, item?.line ?? -1, "Send one", true);
  const saved = readFileSync(vault.checklist, "utf8");
  expect(saved).toBe(windows.replace("[ ] Send one", "[x] Send one"));
});

test("text in an older encoding is refused and left alone", () => {
  const bytes = Buffer.from(FILE.replace("Some words", "Caf\u00e9"), "latin1");
  writeFileSync(vault.checklist, bytes);
  expect(() => setChecked(vault, 2, "Send one", true)).toThrow("not UTF-8");
  expect(readFileSync(vault.checklist).equals(bytes)).toBe(true);
});

test("a very long line is read quickly", () => {
  const lines = [`<!-- sites:${" ".repeat(50_000)}`, "<!-- sites:".repeat(20_000)];
  writeFileSync(vault.checklist, lines.map((line) => `- [ ] a ${line}`).join("\n"));
  const started = performance.now();
  listItems(vault);
  expect(performance.now() - started).toBeLessThan(1000);
});
