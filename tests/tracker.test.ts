import { beforeEach, describe, expect, test } from "bun:test";
import { readFileSync, writeFileSync } from "node:fs";
import { listBrokers } from "../src/core/brokers.ts";
import { formatCsv, parseCsv } from "../src/core/csv.ts";
import { addRow, listRows, seedRows, submitFound, updateRow } from "../src/core/tracker.ts";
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
  const url = "https://example.com/?near=Miami,FL";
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

test("a file that can't be understood is never overwritten", () => {
  const damaged = onDisk().replace("found", "fuond");
  writeFileSync(vault.tracker, damaged);
  expect(() => updateRow(vault, "person-01", "spokeo", { notes: "x" })).toThrow("row 1");
  expect(onDisk()).toBe(damaged);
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
