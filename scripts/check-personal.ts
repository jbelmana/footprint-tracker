// Runs before each commit, see hooks/pre-commit. With --all it checks every tracked file.
//
// A file that was looked at and is fine goes in hooks/looked-at.txt with its checksum. If the
// file changes, it has to be looked at again.
import { existsSync, readFileSync } from "node:fs";
import { readPeople } from "../src/core/people.ts";
import { findPersonal } from "../src/core/personal.ts";
import { openVault } from "../src/core/vault.ts";

const LOOKED_AT = "hooks/looked-at.txt";
const PICTURE = /\.(avif|bmp|gif|heic|ico|jpe?g|p[bgnp]m|pdf|png|svg|tiff?|webp)$/i;
const STAGED = ["diff", "--cached", "--name-only", "-z", "--diff-filter=d"];

const { people, unreadable } = readPeople(openVault());
if (unreadable.length > 0) {
  // Their details can't be looked for, so a clean result would mean nothing.
  console.error(`Not committed. Can't read ${unreadable.join(", ")} in the vault.`);
  process.exit(1);
}

const lookedAt = existsSync(LOOKED_AT) ? readFileSync(LOOKED_AT, "utf8").split(/\r?\n/) : [];
const list = git(...(process.argv.includes("--all") ? ["ls-files", "-z"] : STAGED));
const files = list.toString().split("\0").filter(Boolean);
const findings = files.flatMap((file) => {
  // ":file" is the staged version, which is what the commit will hold.
  const content = git("show", `:${file}`);
  const entry = `${new Bun.CryptoHasher("sha256").update(content).digest("hex")}  ${file}`;
  if (lookedAt.includes(entry)) return [];
  const problems =
    content.includes(0) || PICTURE.test(file)
      ? ["something only a person can check"]
      : findPersonal(`${file}\n${content}`, people);
  return problems.map((problem) => `${file} has ${problem}\n    ${entry}`);
});

if (findings.length > 0) {
  console.error(findings.join("\n"));
  console.error(`\nNot committed. If a file is fine, add its second line to ${LOOKED_AT}.`);
  process.exit(1);
}

function git(...args: string[]): Buffer {
  const { stdout, stderr, exitCode } = Bun.spawnSync(["git", ...args]);
  if (exitCode !== 0) throw new Error(stderr.toString());
  return stdout;
}
