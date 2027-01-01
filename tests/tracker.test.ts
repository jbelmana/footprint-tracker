import { beforeEach, describe, expect, test } from "bun:test";
import { readFileSync, writeFileSync } from "node:fs";
import { listBrokers } from "../src/core/brokers.ts";
import { formatCsv, parseCsv } from "../src/core/csv.ts";
import { addRow, listRows, seedRows, submitFound, updateRow } from "../src/core/tracker.ts";
import { DamagedFile } from "../src/core/errors.ts";
import type { Vault } from "../src/core/vault.ts";
import { emptyVault } from "./helpers.ts";

let vault: Vault;
beforeEach(() => {
  vault = emptyVault();
  addRow(vault, "person-01", "spokeo", "people-search");
});
const onDisk = () => readFileSync(vault.tracker, "utf8");

test("notes and links come back exactly as typed", () => {
  const notes = 'said "no", then\nyes, twice';
  const url = "https://example.com/?near=Columbus,OH";
  updateRow(vault, "person-01", "spokeo", { notes, url });
  expect(listRows(vault)).toHaveLength(1);
  expect(listRows(vault)[0]).toMatchObject({ notes, url });
});

test("CSV survives a round trip, and Windows line endings", () => {
  const rows = [["a", "", 'b"c'], ["d,e", "f\ng", ""]];
  expect(parseCsv(formatCsv(rows))).toEqual(rows);
  expect(parseCsv("a,b\r\nc,d\r\n")).toEqual([["a", "b"], ["c", "d"]]);
  expect(() => parseCsv('a,"b')).toThrow("inside a quoted cell");
});

describe("when something else changed the row first", () => {
  test("the write is refused and the file stays as it was", () => {
    updateRow(vault, "person-01", "spokeo", { status: "submitted" }, "found");
    const before = onDisk();
    const late = () => updateRow(vault, "person-01", "spokeo", { status: "clear" }, "found");
    expect(late).toThrow("spokeo is now submitted, you last saw found");
    expect(onDisk()).toBe(before);
  });
});

test("a link that would run code is refused", () => {
  const bad = () => updateRow(vault, "person-01", "spokeo", { url: "javascript:alert(1)" });
  expect(bad).toThrow("http:// or https://");
});

describe("a file we would lose something from", () => {
  const ROW = "person-01,spokeo,people-search,,found,,,,0,,";
  test.each([
    ["an unknown status", ROW, ROW.replace("found", "fuond")],
    ["a comma added to a note without quotes", ROW, `${ROW}one, two`],
    ["a quote inside a note", ROW, `${ROW}said "no"`],
    ["text after a quoted note", ROW, `${ROW}"no" twice`],
    ["a quote that never closes", ROW, `${ROW}"no`],
    ["a date in another form", ROW, ROW.replace(",,0,,", ",1/5/2027,0,,")],
    ["a day that doesn't exist", ROW, ROW.replace(",,0,,", ",2026-02-30,0,,")],
    ["a count that is too high", ROW, ROW.replace(",0,", ",5,")],
    ["a count that would already be clear", ROW, ROW.replace("found,,,,0", "confirmed,,,,2")],
    ["a link that would run code", ROW, ROW.replace(",,found", ",javascript:alert(1),found")],
    ["two names in one cell", "person_id,site", '"person_id,site"'],
    ["no person", ROW, ROW.replace("person-01", "")],
    ["a renamed column", "notes", "Notes"],
    ["an extra column", "notes", "notes,colour"],
  ])("is refused and left alone: %s", (_, from, to) => {
    const damaged = onDisk().replace(from, to);
    expect(damaged).not.toBe(onDisk());
    writeFileSync(vault.tracker, damaged);
    expect(() => updateRow(vault, "person-01", "spokeo", { notes: "x" })).toThrow(DamagedFile);
    expect(onDisk()).toBe(damaged);
  });
});

test("text in an older encoding is refused and left alone", () => {
  const bytes = Buffer.from(onDisk().replace(/,\n$/, ",caf\u00e9\n"), "latin1");
  writeFileSync(vault.tracker, bytes);
  expect(() => listRows(vault)).toThrow("not UTF-8");
  expect(() => addRow(vault, "person-02", "spokeo", "x")).toThrow("not UTF-8");
  expect(readFileSync(vault.tracker).equals(bytes)).toBe(true);
});

test("a row needs a site", () => {
  expect(() => addRow(vault, "person-01", " ", "x")).toThrow("needs a site");
});

test("a file saved by Excel keeps every row", () => {
  addRow(vault, "person-02", "radaris", "people-search");
  const before = listRows(vault);
  for (const ending of ["\r\n", "\r"]) {
    writeFileSync(vault.tracker, `\uFEFF${onDisk().replaceAll("\n", ending)}`);
    expect(listRows(vault)).toEqual(before);
    updateRow(vault, "person-01", "spokeo", { notes: "" });
    expect(listRows(vault)).toEqual(before);
  }
});

test("seeding adds the missing sites once", () => {
  expect(seedRows(vault, "person-01")).toBe(listBrokers().length - 1);
  expect(seedRows(vault, "person-01")).toBe(0);
  expect(() => addRow(vault, "person-01", "spokeo", "x")).toThrow("already has a row");
});

test("marking ticked sites as sent leaves the others alone", () => {
  addRow(vault, "person-01", "radaris", "people-search");
  addRow(vault, "person-02", "spokeo", "people-search");
  const result = submitFound(vault, "person-01", ["spokeo", "nowhere"]);
  expect(result).toEqual({ submitted: ["spokeo"], missing: ["nowhere"] });
  expect(listRows(vault).map((row) => row.status)).toEqual(["submitted", "found", "found"]);
  expect(submitFound(vault, "person-01", ["spokeo"]).submitted).toEqual([]);
});
