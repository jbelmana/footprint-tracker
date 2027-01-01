// Runs before each commit, see hooks/pre-commit. With --all it checks every tracked file.
import { listPeople } from "../src/core/people.ts";
import { findPersonal } from "../src/core/personal.ts";
import { openVault } from "../src/core/vault.ts";

const all = process.argv.includes("--all");
const people = listPeople(openVault());

const files = git(...(all ? ["ls-files", "-z"] : ["diff", "--cached", "--name-only", "-z", "--diff-filter=d"]));
const findings = files
  .split("\0")
  .filter(Boolean)
  .flatMap((file) => {
    // ":file" is the staged version, which is what the commit will hold.
    const text = git("show", `:${file}`);
    if (text.includes("\0")) {
      return all ? [] : [`${file} isn't text, so look at it yourself`];
    }
    return findPersonal(text, people).map((finding) => `${file} has ${finding}`);
  });

if (findings.length > 0) {
  console.error(findings.join("\n"));
  console.error("\nNot committed. If this is fine, commit again with --no-verify.");
  process.exit(1);
}

function git(...args: string[]): string {
  const { stdout, stderr, exitCode } = Bun.spawnSync(["git", ...args]);
  if (exitCode !== 0) throw new Error(stderr.toString());
  return stdout.toString();
}
