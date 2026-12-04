// CI entry for the browser step. Prints one clear line, then runs the full
// suite, the affected specs, or nothing. A partial run does not set
// MORTAR_CONTRACT_FULL, so the catalogue reporter does not demand every component.

import { appendFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import {
  isResolvedBase,
  parseChangedNames,
  parsePlaywrightList,
  planBrowserRuns,
  selectBrowserTests,
  unionSelection,
} from "./browser-selection.mjs";

const event = process.env.EVENT_NAME ?? "";
const base = (process.env.BASE_SHA ?? "").trim();

function commitExists(sha) {
  try {
    execFileSync("git", ["cat-file", "-e", `${sha}^{commit}`], {
      stdio: "ignore",
    });
    return true;
  } catch {
    return false;
  }
}

function ensureBase(sha) {
  if (commitExists(sha)) return true;
  try {
    execFileSync("git", ["fetch", "--no-tags", "origin", sha], {
      stdio: "inherit",
    });
  } catch {
    return false;
  }
  return commitExists(sha);
}

function changedSince(sha) {
  const status = execFileSync(
    "git",
    ["diff", "-M", "--name-status", sha, "HEAD"],
    { encoding: "utf8" },
  );
  return parseChangedNames(status);
}

function failureLine(error) {
  const text = [error.stderr, error.stdout, error.message]
    .filter(Boolean)
    .join("\n");
  const line = text
    .split(/\r?\n/)
    .map((part) => part.trim())
    .find(Boolean);
  return (line ?? "unknown error").slice(0, 300);
}

function listOnlyChanged(sha) {
  const env = { ...process.env };
  delete env.MORTAR_CONTRACT_FULL;
  let output = "";
  try {
    output = execFileSync(
      "npx",
      [
        "playwright",
        "test",
        "--list",
        "--reporter=json",
        `--only-changed=${sha}`,
      ],
      { encoding: "utf8", env, stdio: ["ignore", "pipe", "pipe"] },
    );
  } catch (error) {
    const text = `${error.stdout ?? ""}\n${error.stderr ?? ""}`;
    if (/No tests found/i.test(text)) return [];
    throw error;
  }
  return parsePlaywrightList(output);
}

function decide() {
  if (
    event === "workflow_dispatch" ||
    event === "schedule" ||
    !isResolvedBase(base)
  )
    return selectBrowserTests({ changedFiles: [], event, base });
  if (!ensureBase(base))
    return selectBrowserTests({ changedFiles: [], event, base: "" });
  let changed;
  try {
    changed = changedSince(base);
  } catch (error) {
    return {
      mode: "full",
      specs: [],
      components: null,
      reason: `could not diff ${base} (${failureLine(error)})`,
    };
  }
  let decision = selectBrowserTests({ changedFiles: changed, event, base });
  if (decision.mode === "full") return decision;
  try {
    return unionSelection(decision, listOnlyChanged(base));
  } catch (error) {
    return {
      mode: "full",
      specs: [],
      components: null,
      reason: `Playwright --only-changed failed (${failureLine(error)})`,
    };
  }
}

const decision = decide();
const plan = planBrowserRuns(decision, isResolvedBase(base) ? base : undefined);
console.log(plan.log);
if (process.env.GITHUB_STEP_SUMMARY)
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${plan.log}\n\n`);

const partialEnv = { ...process.env };
delete partialEnv.MORTAR_CONTRACT_FULL;
for (const [bin, ...args] of plan.commands) {
  execFileSync(bin, args, {
    stdio: "inherit",
    env: bin === "npm" ? process.env : partialEnv,
  });
}
