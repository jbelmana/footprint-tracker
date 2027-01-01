// Where the personal files live. The whole folder is ignored by git.
import { renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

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

/** Write to a second file and swap it in, so a crash can't leave half a file behind. */
export function replaceFile(path: string, text: string): void {
  const temporary = `${path}.tmp`;
  writeFileSync(temporary, text, { mode: 0o600 });
  renameSync(temporary, path);
}
