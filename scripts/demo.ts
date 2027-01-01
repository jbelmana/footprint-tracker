// Start the app on invented people, in a temporary folder that is deleted on exit.
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "vite";
import { addDays, localToday } from "../src/core/lifecycle.ts";
import { recheckRow, seedRows, updateRow } from "../src/core/tracker.ts";
import { openVault } from "../src/core/vault.ts";
import { createApp } from "../src/server/app.ts";

const PORT = 4317;
const vault = openVault(mkdtempSync(join(tmpdir(), "footprint-demo-")));
cpSync(join(import.meta.dir, "..", "example"), vault.root, { recursive: true });
process.on("exit", () => rmSync(vault.root, { recursive: true, force: true }));
process.on("SIGINT", () => process.exit());
process.on("SIGTERM", () => process.exit());

const daysAgo = (days: number) => addDays(localToday(), -days);
const ME = "person-01";
seedRows(vault, ME);
seedRows(vault, "person-02");

for (const site of ["acxiom", "lexisnexis", "epsilon", "spokeo", "beenverified", "nuwber"]) {
  updateRow(vault, ME, site, { status: "submitted" }, undefined, daysAgo(230));
}
for (const site of ["spokeo", "beenverified", "nuwber"]) {
  updateRow(vault, ME, site, { status: "confirmed" }, undefined, daysAgo(220));
}
recheckRow(vault, ME, "spokeo", "clean", undefined, daysAgo(120));
recheckRow(vault, ME, "spokeo", "clean", undefined, daysAgo(20));
recheckRow(vault, ME, "beenverified", "clean", undefined, daysAgo(120));
recheckRow(vault, ME, "nuwber", "relisted", undefined, daysAgo(30));
updateRow(vault, ME, "nuwber", { notes: "Back again, with the old address." });
updateRow(vault, ME, "radaris", { url: "https://example.com/listing" });

await build({ logLevel: "warn" });
Bun.serve({ hostname: "127.0.0.1", port: PORT, fetch: createApp(vault, PORT).fetch });
console.log(`http://127.0.0.1:${PORT}, with invented people. Press Ctrl+C to stop.`);
