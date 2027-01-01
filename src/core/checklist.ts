// checklist.md is a plain Markdown to-do list for the steps only a person can do. It can be
// edited by hand, and the page ticks boxes in the same file.
//
// A line can name the sites it covers in a comment that Markdown doesn't show:
//   - [ ] Send the PeopleConnect form <!-- sites: intelius,truthfinder -->
import { existsSync } from "node:fs";
import { NotFound, Stale } from "./errors.ts";
import { readText, replaceFile, type Vault } from "./vault.ts";

const BOX = /^(\s*[-*]\s+)\[([ xX])\]\s+(.*)$/;
const MARK = /^(\s*[-*]\s+\[)[ xX](\])/;
const HEADING = /^#{1,6}\s+(.*)$/;
const SITES = /<!-- *sites:([^<>]*)-->/;

export interface ChecklistItem {
  line: number;
  section: string;
  text: string;
  checked: boolean;
  sites: string[];
}

export function listItems(vault: Vault): ChecklistItem[] {
  let section = "";
  return readLines(vault).flatMap((content, line) => {
    section = content.trim().match(HEADING)?.[1]?.trim() ?? section;
    const item = parseItem(content);
    return item ? [{ line, section, ...item }] : [];
  });
}

export function tickedSites(vault: Vault): string[] {
  const ticked = listItems(vault).filter((item) => item.checked);
  return [...new Set(ticked.flatMap((item) => item.sites))];
}

/** `text` is what the caller saw on that line. If the file was edited since, don't touch it. */
export function setChecked(vault: Vault, line: number, text: string, checked: boolean): void {
  const lines = readLines(vault);
  const content = lines[line];
  const item = content === undefined ? undefined : parseItem(content);
  if (content === undefined || !item) throw new NotFound(`line ${line + 1} has no box`);
  if (item.text !== text) throw new Stale("the checklist has changed");
  lines[line] = content.replace(MARK, `$1${checked ? "x" : " "}$2`);
  replaceFile(vault.checklist, lines.join("\n"));
}

function readLines(vault: Vault): string[] {
  return existsSync(vault.checklist) ? readText(vault.checklist).split("\n") : [];
}

function parseItem(content: string): Omit<ChecklistItem, "line" | "section"> | undefined {
  const [, , mark, body] = content.trimEnd().match(BOX) ?? [];
  if (mark === undefined || body === undefined) return undefined;
  const sites = body.match(SITES)?.[1]?.split(",") ?? [];
  return {
    text: body.replace(SITES, "").trim(),
    checked: mark !== " ",
    sites: sites.map((site) => site.trim()).filter(Boolean),
  };
}
