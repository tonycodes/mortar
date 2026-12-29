// Fails when a branch changes src/ without adding or rewording an entry under
// "## Unreleased" in CHANGELOG.md. CI runs it on every pull request:
//   node scripts/check-changelog.mjs --base origin/main
import { execFileSync } from "node:child_process";
import { parseArgs } from "node:util";
import { groups } from "./auto-release/changelog.mjs";

const { base } = parseArgs({
  options: { base: { type: "string", default: "origin/main" } },
}).values;
const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
const entries = (ref) => [
  ...groups(git("show", `${ref}:CHANGELOG.md`)).values(),
];

const from = git("merge-base", base, "HEAD").trim();
const changed = git(
  "diff",
  "--name-only",
  "--no-renames",
  from,
  "HEAD",
  "--",
  "src/",
)
  .split("\n")
  .filter(Boolean);
const before = new Set(entries(from).flat());
const added = entries("HEAD")
  .flat()
  .filter((entry) => /^[-*+] \S/.test(entry) && !before.has(entry));

if (changed.length && !added.length) {
  console.error(
    `src/ changed, but CHANGELOG.md has no new entry under "## Unreleased". Say what changes for people who use Mortar.\n${changed.map((file) => `  ${file}`).join("\n")}`,
  );
  process.exitCode = 1;
} else
  console.log(
    changed.length
      ? `src/ changed and CHANGELOG.md has ${added.length} new or reworded Unreleased entries.`
      : "src/ is unchanged, so no changelog entry is needed.",
  );
