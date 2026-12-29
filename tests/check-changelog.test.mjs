// scripts/check-changelog.mjs: a change to src/ needs an Unreleased entry.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const SCRIPT = fileURLToPath(
  new URL("../scripts/check-changelog.mjs", import.meta.url),
);
const changelog = (unreleased, released = "- Old entry.") =>
  `# Changelog\n\n## Unreleased\n\n### Added\n\n${unreleased}\n\n## 0.1.0\n\n${released}\n`;
const BASE = {
  "src/kanban.tsx": "export const a = 1;\n",
  "docs/guide.md": "Guide\n",
  "CHANGELOG.md": changelog("- **`Board`**: a board."),
};

function repository(t) {
  const cwd = mkdtempSync(join(tmpdir(), "mortar-changelog-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const env = {
    ...process.env,
    TZ: "UTC",
    GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_CONFIG_SYSTEM: "/dev/null",
    GIT_AUTHOR_NAME: "Test",
    GIT_AUTHOR_EMAIL: "test@example.com",
    GIT_COMMITTER_NAME: "Test",
    GIT_COMMITTER_EMAIL: "test@example.com",
    GIT_AUTHOR_DATE: "2026-01-01T00:00:00Z",
    GIT_COMMITTER_DATE: "2026-01-01T00:00:00Z",
  };
  const git = (...args) => execFileSync("git", args, { cwd, env });
  const commit = (files) => {
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(dirname(join(cwd, path)), { recursive: true });
      if (text === null) rmSync(join(cwd, path));
      else writeFileSync(join(cwd, path), text);
    }
    git("add", "-A");
    git("commit", "-q", "-m", "change");
  };
  git("init", "-q", "-b", "main");
  commit(BASE);
  git("checkout", "-q", "-b", "feature");
  const check = (base = "main") => {
    const run = spawnSync(process.execPath, [SCRIPT, "--base", base], {
      cwd,
      env,
      encoding: "utf8",
    });
    return { status: run.status, output: run.stdout + run.stderr };
  };
  return { git, commit, check };
}

const MISSING = /src\/ changed.*Unreleased/s;

test("a src change with no changelog entry fails and names the file", (t) => {
  const { commit, check } = repository(t);
  commit({ "src/kanban.tsx": "export const a = 2;\n" });
  const { status, output } = check();
  assert.equal(status, 1, output);
  assert.match(output, MISSING);
  assert.match(output, /src\/kanban\.tsx/);
});

test("deleting or moving a file out of src needs an entry too", (t) => {
  const { commit, check } = repository(t);
  commit({
    "src/kanban.tsx": null,
    "docs/kanban.tsx": BASE["src/kanban.tsx"],
  });
  const { status, output } = check();
  assert.equal(status, 1, output);
  assert.match(output, MISSING);
});

test("a new or reworded Unreleased entry passes", (t) => {
  for (const entry of [
    "- **`Board`**: a board.\n- **`Board` effects**: cards glide.",
    "- **`Board`**: a board whose cards glide.",
  ]) {
    const { commit, check } = repository(t);
    commit({
      "src/kanban.tsx": "export const a = 2;\n",
      "CHANGELOG.md": changelog(entry),
    });
    const { status, output } = check();
    assert.equal(status, 0, output);
  }
});

test("changelog edits that add no Unreleased entry fail", (t) => {
  for (const text of [
    changelog("- **`Board`**: a board.", "- Old entry.\n- Added too late."),
    changelog("- **`Board`**: a board.\n\n### Fixed"),
    changelog(""),
  ]) {
    const { commit, check } = repository(t);
    commit({ "src/kanban.tsx": "export const a = 2;\n", "CHANGELOG.md": text });
    const { status, output } = check();
    assert.equal(status, 1, output);
    assert.match(output, MISSING);
  }
});

test("a change outside src needs no entry", (t) => {
  const { commit, check } = repository(t);
  commit({ "docs/guide.md": "New guide\n" });
  const { status, output } = check();
  assert.equal(status, 0, output);
});

test("src changes that only landed on the base are not the branch's", (t) => {
  const { git, commit, check } = repository(t);
  commit({ "docs/guide.md": "New guide\n" });
  git("checkout", "-q", "main");
  commit({ "src/kanban.tsx": "export const a = 3;\n" });
  git("checkout", "-q", "feature");
  const { status, output } = check();
  assert.equal(status, 0, output);
});

test("an unknown base fails instead of passing", (t) => {
  const { check } = repository(t);
  const { status, output } = check("no-such-ref");
  assert.notEqual(status, 0);
  assert.match(output, /no-such-ref/);
});
