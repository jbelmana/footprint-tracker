// Where the personal files live. The whole folder is ignored by git.
import { chmodSync, existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { DamagedFile } from "./errors.ts";

const PROJECT = join(import.meta.dir, "..", "..");

export const BROKERS_FILE = join(PROJECT, "data", "brokers.json");
export const PAGE_DIR = join(PROJECT, "dist");

/** Paths inside one vault. The tests and the demo each make their own. */
export function openVault(root = process.env.FOOTPRINT_VAULT || join(PROJECT, "vault")) {
  return {
    root,
    people: join(root, "people"),
    tracker: join(root, "tracker.csv"),
    checklist: join(root, "checklist.md"),
    reports: join(root, "reports"),
    evidence: join(root, "evidence"),
  };
}
export type Vault = ReturnType<typeof openVault>;

/** Let only this user open the vault, whatever the files inside it allow. */
export function lockVault(vault: Vault): void {
  if (existsSync(vault.root)) chmodSync(vault.root, 0o700);
}

/**
 * Read a file that will be written again. Excel can save in an older encoding, and reading
 * that as UTF-8 would swap its accented letters for question marks.
 */
export function readText(path: string): string {
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(readFileSync(path));
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    throw new DamagedFile(`${basename(path)} is not UTF-8, save it again as "CSV UTF-8" or UTF-8 text`);
  }
}

/** Write to a second file and swap it in, so a crash can't leave half a file behind. */
export function replaceFile(path: string, text: string): void {
  const temporary = `${path}.${process.pid}.tmp`;
  writeFileSync(temporary, text, { mode: 0o600 });
  renameSync(temporary, path);
}
