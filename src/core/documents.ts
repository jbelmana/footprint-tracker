// Reports and screenshots kept in the vault. Both are only ever read.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Vault } from "./vault.ts";

export interface Evidence {
  file: string;
  date: string;
  site: string;
}

export function listReports(vault: Vault): string[] {
  if (!existsSync(vault.reports)) return [];
  return readdirSync(vault.reports)
    .filter((file) => file.endsWith(".md"))
    .sort()
    .reverse();
}

/** Only a name from the list is opened, so "../people/person-01.json" can't get through. */
export function readReport(vault: Vault, file: string): string | undefined {
  if (!listReports(vault).includes(file)) return undefined;
  return readFileSync(join(vault.reports, file), "utf8");
}

/** Screenshots are named 2026-05-01-spokeo.png. Anything else in the folder is ignored. */
export function listEvidence(vault: Vault): Evidence[] {
  if (!existsSync(vault.evidence)) return [];
  return readdirSync(vault.evidence)
    .flatMap((file) => {
      const [, date, site] = file.match(/^(\d{4}-\d{2}-\d{2})-([\w-]+)\.(?:png|jpe?g|webp)$/i) ?? [];
      return date && site ? [{ file, date, site }] : [];
    })
    .sort((a, b) => b.date.localeCompare(a.date) || a.site.localeCompare(b.site));
}

export function readEvidence(vault: Vault, file: string): string | undefined {
  const known = listEvidence(vault).some((evidence) => evidence.file === file);
  return known ? join(vault.evidence, file) : undefined;
}
