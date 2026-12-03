import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  componentGrep,
  parseChangedNames,
  parsePlaywrightList,
  planBrowserRuns,
  selectBrowserTests,
  unionSelection,
} from "../scripts/browser-selection.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASE = "a".repeat(40);
const select = (changedFiles, extra = {}) =>
  selectBrowserTests({
    changedFiles,
    event: "pull_request",
    base: BASE,
    ...extra,
  });

function exportsIn(source) {
  return readdirSync(join(ROOT, "manifests"))
    .filter((name) => name.endsWith(".json"))
    .map((name) =>
      JSON.parse(readFileSync(join(ROOT, "manifests", name), "utf8")),
    )
    .filter((manifest) => manifest.source === source)
    .map((manifest) => manifest.export)
    .sort((a, b) => a.localeCompare(b));
}

test("workflow_dispatch, schedule, and an unresolved base run the full suite", () => {
  const dispatch = select(["README.md"], { event: "workflow_dispatch" });
  const nightly = select([], { event: "schedule" });
  const missing = select(["src/slider.tsx"], { base: "" });
  const zeros = select(["src/slider.tsx"], { base: "0".repeat(40) });
  const malformed = select(["src/slider.tsx"], { base: "main" });
  for (const result of [dispatch, nightly, missing, zeros, malformed])
    assert.equal(result.mode, "full");
  assert.match(dispatch.reason, /workflow_dispatch/);
  assert.match(nightly.reason, /schedule/);
  assert.match(missing.reason, /base/);
  assert.match(zeros.reason, /base/);
});

test("shared and global files run the full suite", () => {
  const shared = [
    "playwright.config.mjs",
    "playwright.visual.config.mjs",
    "tests/support/preview.mjs",
    "tests/browser/fixtures/shadow/main.tsx",
    "tests/fixtures/clean-app/src/App.tsx",
    "src/tokens.css",
    "src/foundation.css",
    "styles.css",
    "playground/styles.css",
    "package.json",
    "package-lock.json",
    "vite.config.ts",
    "tsconfig.json",
    "tsconfig.playground.json",
    ".github/workflows/check.yml",
    ".github/workflows/release.yml",
    "src/internal.tsx",
    "src/icons.tsx",
    "src/navigation.tsx",
    "src/heading.ts",
    "scripts/browser-selection.mjs",
    "scripts/run-affected-browser.mjs",
    "src/not-a-component-yet.tsx",
  ];
  for (const file of shared) {
    const result = select([file]);
    assert.equal(result.mode, "full", file);
    assert.ok(result.reason.includes(file), `${file} → ${result.reason}`);
  }
});

test("one shared file forces the full suite even beside a component edit", () => {
  const result = select(["src/slider.tsx", "package.json"]);
  assert.equal(result.mode, "full");
  assert.match(result.reason, /package\.json/);
});

test("a component source maps to the sweep filtered to its exports", () => {
  const result = select(["src/slider.tsx"]);
  assert.equal(result.mode, "partial");
  assert.deepEqual(result.specs, ["tests/browser/components.spec.mjs"]);
  assert.deepEqual(result.components, ["Slider"]);
});

test("a multi-export source maps every declared export and its extra specs", () => {
  const result = select(["src/primitives.tsx"]);
  assert.equal(result.mode, "partial");
  assert.deepEqual(result.components, exportsIn("src/primitives.tsx"));
  for (const spec of [
    "tests/browser/components.spec.mjs",
    "tests/browser/controls.spec.mjs",
    "tests/browser/interactions.spec.mjs",
    "tests/browser/motion.spec.mjs",
    "tests/browser/icon-slots.spec.mjs",
  ])
    assert.ok(result.specs.includes(spec), spec);
});

test("a preview and a manifest map to that component, not the whole source file", () => {
  for (const file of [
    "previews/ButtonPreview.tsx",
    "manifests/mortar-button.json",
  ]) {
    const result = select([file]);
    assert.equal(result.mode, "partial", file);
    assert.deepEqual(result.components, ["Button"], file);
    assert.ok(result.specs.includes("tests/browser/components.spec.mjs"), file);
    assert.ok(result.specs.includes("tests/browser/controls.spec.mjs"), file);
  }
  const slider = select(["./previews/SliderPreview.tsx"]);
  assert.deepEqual(slider.components, ["Slider"]);
  assert.deepEqual(slider.specs, ["tests/browser/components.spec.mjs"]);
});

test("phone-width components also select the extended spec", () => {
  const result = select(["src/workspace.tsx"]);
  assert.deepEqual(result.components, [
    "CommandPalette",
    "SlideOver",
    "StackedList",
  ]);
  assert.ok(result.specs.includes("tests/browser/extended.spec.mjs"));
  assert.ok(result.specs.includes("tests/browser/motion.spec.mjs"));
});

test("family styles, the catalogue, and a helper map without a component filter", () => {
  const calendar = select(["src/calendar.css"]);
  assert.equal(calendar.mode, "partial");
  assert.equal(calendar.components, null);
  assert.ok(calendar.specs.includes("tests/browser/components.spec.mjs"));

  const catalog = select(["catalog.json"]);
  assert.equal(catalog.components, null);
  for (const spec of [
    "tests/browser/components.spec.mjs",
    "tests/browser/extended.spec.mjs",
    "tests/browser/harness.spec.mjs",
    "tests/browser/playground.spec.mjs",
  ])
    assert.ok(catalog.specs.includes(spec), spec);

  const grid = select(["src/data-grid.ts"]);
  assert.deepEqual(grid.components, ["DataGrid"]);
  assert.ok(
    grid.specs.includes("tests/browser/data-grid-performance.spec.mjs"),
  );

  const dates = select(["src/dates.ts"]);
  assert.deepEqual(dates.components, [
    "Calendar",
    "DatePicker",
    "DateRangePicker",
  ]);
  assert.ok(dates.specs.includes("tests/browser/motion.spec.mjs"));
});

test("a shared preview fixture runs the sweep unfiltered", () => {
  const result = select(["previews/EcommerceFixture.tsx"]);
  assert.equal(result.mode, "partial");
  assert.equal(result.components, null);
  assert.ok(result.specs.includes("tests/browser/components.spec.mjs"));
});

test("docs and files the import graph can see do not force browser specs", () => {
  const docs = select(["README.md", "CHANGELOG.md", "docs/agents.md"]);
  assert.equal(docs.mode, "skip");
  assert.deepEqual(docs.specs, []);
  for (const file of ["cli/render.mjs", "scripts/test-contract.mjs"]) {
    const result = select([file]);
    assert.equal(result.mode, "skip", file);
    assert.deepEqual(result.specs, [], file);
  }
});

test("a changed browser spec selects itself", () => {
  const result = select(["tests/browser/motion.spec.mjs"]);
  assert.equal(result.mode, "partial");
  assert.deepEqual(result.specs, ["tests/browser/motion.spec.mjs"]);
  assert.equal(result.components, null);
});

test("a catalogue filter and an import-graph spec stay distinct", () => {
  const slider = select(["src/slider.tsx"]);
  const withGraph = unionSelection(slider, [
    "tests/browser/render-audit.spec.mjs",
  ]);
  assert.deepEqual(withGraph.components, ["Slider"]);
  assert.deepEqual(withGraph.specs, [
    "tests/browser/components.spec.mjs",
    "tests/browser/render-audit.spec.mjs",
  ]);
  const broadened = unionSelection(slider, [
    "tests/browser/components.spec.mjs",
  ]);
  assert.equal(broadened.components, null);
  assert.equal(unionSelection(select(["README.md"]), []).mode, "skip");
});

test("the catalogue filter does not treat Button as ButtonGroup", () => {
  assert.equal(
    componentGrep(["Button", "ButtonGroup"]),
    "(?:^|\\s)(?:ButtonGroup|Button)(?:\\s|$)",
  );
  const pattern = new RegExp(componentGrep(["Button", "ButtonGroup"]));
  assert.match("components.spec.mjs Button light", pattern);
  assert.match("components.spec.mjs Button state:loading", pattern);
  assert.match("components.spec.mjs ButtonGroup dark", pattern);
  assert.match("extended.spec.mjs Button light at 390px", pattern);
  assert.doesNotMatch("components.spec.mjs Buttons light", pattern);
  const buttonOnly = new RegExp(componentGrep(["Button"]));
  assert.match("components.spec.mjs Button light", buttonOnly);
  assert.doesNotMatch("components.spec.mjs ButtonGroup light", buttonOnly);
});

test("rename entries keep both paths", () => {
  assert.deepEqual(
    parseChangedNames(
      [
        "M\tsrc/slider.tsx",
        "R100\tsrc/tokens.css\tsrc/token.css",
        "A\tREADME.md",
      ].join("\n"),
    ),
    ["src/slider.tsx", "src/tokens.css", "src/token.css", "README.md"],
  );
});

test("playwright --list output becomes a spec list", () => {
  // Paths are relative to testDir (tests/browser), including inside describes.
  const output = [
    "Listing tests:",
    "  [browser] › motion.spec.mjs:30:3 › with motion › Modal eases in",
    "  [browser] › motion.spec.mjs:74:3 › with motion › SlideOver slides in",
    "  [performance] › data-grid-performance.spec.mjs:16:1 › DataGrid stays fast",
    "Total: 3 tests in 2 files",
  ].join("\n");
  assert.deepEqual(parsePlaywrightList(output), [
    "tests/browser/data-grid-performance.spec.mjs",
    "tests/browser/motion.spec.mjs",
  ]);
  const json = JSON.stringify({
    config: {},
    suites: [
      {
        specs: [{ file: "render-audit.spec.mjs" }],
        suites: [{ specs: [{ file: "tests/browser/motion.spec.mjs" }] }],
      },
    ],
  });
  assert.deepEqual(parsePlaywrightList(json), [
    "tests/browser/motion.spec.mjs",
    "tests/browser/render-audit.spec.mjs",
  ]);
  assert.deepEqual(parsePlaywrightList('{"suites":[]}'), []);
});

test("partial plans filter the sweep and run performance without the browser dependency", () => {
  const slider = planBrowserRuns(select(["src/slider.tsx"]), BASE);
  assert.match(slider.log, /partial suite/);
  assert.match(slider.log, /against a{40}/);
  assert.deepEqual(slider.commands, [
    [
      "npx",
      "playwright",
      "test",
      "--project=browser",
      "tests/browser/components.spec.mjs",
      "--grep",
      "(?:^|\\s)(?:Slider)(?:\\s|$)",
    ],
  ]);

  const grid = planBrowserRuns(select(["src/grid.tsx"]));
  assert.deepEqual(grid.commands.at(-1), [
    "npx",
    "playwright",
    "test",
    "--project=performance",
    "--no-deps",
    "tests/browser/data-grid-performance.spec.mjs",
  ]);
  assert.ok(
    grid.commands.every(
      (command) =>
        command.includes("--project=browser") ||
        command.includes("--project=performance"),
    ),
  );

  const skipped = planBrowserRuns(select(["README.md"]));
  assert.deepEqual(skipped.commands, []);
  assert.match(
    skipped.log,
    /no affected specs for this change; skipping the browser suite/,
  );

  const full = planBrowserRuns(select(["package.json"]));
  assert.match(full.log, /full suite/);
  assert.deepEqual(full.commands, [["npm", "run", "test:browser"]]);
});
