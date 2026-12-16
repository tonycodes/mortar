// Decides which Playwright browser specs a change must run.
//
// Specs open the built playground, so Playwright's --only-changed import graph
// never sees component source, family styles, or the catalogue. This map covers
// those files. The runner unions the result with `playwright test --list
// --only-changed=<base>`. Shared files, a manual run, the nightly schedule, and
// an unresolved base run the full suite instead.

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const COMPONENTS = "tests/browser/components.spec.mjs";
const EXTENDED = "tests/browser/extended.spec.mjs";
const PERF = "tests/browser/data-grid-performance.spec.mjs";
const PHONE = new Set([
  "CommandPalette",
  "ConfirmDialog",
  "DocsShell",
  "PlanComparison",
]);
const CATALOG_SPECS = [
  COMPONENTS,
  EXTENDED,
  "tests/browser/harness.spec.mjs",
  "tests/browser/playground.spec.mjs",
];
const PLAYGROUND_SPECS = [
  ...CATALOG_SPECS,
  "tests/browser/brand-builder.spec.mjs",
  "tests/browser/tool-pages.spec.mjs",
];

// Specs for a source file beyond the catalogue sweep of the components it declares.
const EXTRA = {
  "src/primitives.tsx": [
    "tests/browser/controls.spec.mjs",
    "tests/browser/interactions.spec.mjs",
    "tests/browser/motion.spec.mjs",
    "tests/browser/icon-slots.spec.mjs",
  ],
  "src/feedback.tsx": [
    "tests/browser/controls.spec.mjs",
    "tests/browser/motion.spec.mjs",
  ],
  "src/floating.tsx": [
    "tests/browser/controls.spec.mjs",
    "tests/browser/motion.spec.mjs",
  ],
  "src/workspace.tsx": [
    "tests/browser/controls.spec.mjs",
    "tests/browser/motion.spec.mjs",
  ],
  "src/application.tsx": [
    "tests/browser/application.spec.mjs",
    "tests/browser/navbar-accent-contrast.spec.mjs",
    "tests/browser/controls.spec.mjs",
  ],
  "src/grid.tsx": [PERF],
  "src/display.tsx": [
    "tests/browser/application.spec.mjs",
    "tests/browser/icon-slots.spec.mjs",
  ],
  "src/choice.tsx": ["tests/browser/interactions.spec.mjs"],
  "src/datepicker.tsx": ["tests/browser/motion.spec.mjs"],
  "src/skeleton.tsx": ["tests/browser/interactions.spec.mjs"],
  "src/layout.tsx": [
    "tests/browser/section-layouts.spec.mjs",
    "tests/browser/safe-area.spec.mjs",
  ],
  "src/marketing.tsx": [
    "tests/browser/marketing-cards.spec.mjs",
    "tests/browser/marketing-gaps.spec.mjs",
    "tests/browser/marketing-gaps-contrast.spec.mjs",
    "tests/browser/marketing-gaps-keys.spec.mjs",
    "tests/browser/section-layouts.spec.mjs",
    "tests/browser/inverse.spec.mjs",
  ],
  "src/marketing-sections.tsx": [
    "tests/browser/plan-comparison.spec.mjs",
    "tests/browser/inverse.spec.mjs",
  ],
  "src/docs.tsx": [
    "tests/browser/docs-keys.spec.mjs",
    "tests/browser/playground.spec.mjs",
  ],
  "src/ecommerce.tsx": [
    "tests/browser/playground.spec.mjs",
    "tests/browser/controls.spec.mjs",
  ],
  "src/auth.tsx": ["tests/browser/playground.spec.mjs"],
  "src/foundation.tsx": [
    "tests/browser/theme.spec.mjs",
    "tests/browser/brand-builder.spec.mjs",
    "tests/browser/shadow-root.spec.mjs",
  ],
  "src/on-this-page.tsx": ["tests/browser/on-this-page.spec.mjs"],
  "src/print.tsx": ["tests/browser/print-root.spec.mjs"],
  "src/kanban.tsx": ["tests/browser/kanban.spec.mjs"],
  "src/workbench.tsx": ["tests/browser/workbench.spec.mjs"],
  "src/inspection.tsx": [
    "tests/browser/controls.spec.mjs",
    "tests/browser/playground.spec.mjs",
  ],
};

// Family styles. Tokens, foundation, and the sheets that import them are global.
const STYLE = {
  "src/overlays.css": [
    COMPONENTS,
    "tests/browser/controls.spec.mjs",
    "tests/browser/motion.spec.mjs",
    "tests/browser/interactions.spec.mjs",
  ],
  "src/application.css": [
    COMPONENTS,
    "tests/browser/application.spec.mjs",
    "tests/browser/navbar-accent-contrast.spec.mjs",
  ],
  "src/data.css": [
    COMPONENTS,
    "tests/browser/application.spec.mjs",
    "tests/browser/kanban.spec.mjs",
    "tests/browser/workbench.spec.mjs",
    PERF,
  ],
  "src/charts.css": [COMPONENTS],
  "src/calendar.css": [COMPONENTS],
  "src/marketing.css": [
    COMPONENTS,
    "tests/browser/marketing-cards.spec.mjs",
    "tests/browser/marketing-gaps.spec.mjs",
    "tests/browser/marketing-gaps-contrast.spec.mjs",
    "tests/browser/marketing-gaps-keys.spec.mjs",
    "tests/browser/section-layouts.spec.mjs",
    "tests/browser/inverse.spec.mjs",
    "tests/browser/plan-comparison.spec.mjs",
  ],
  "src/docs.css": [
    COMPONENTS,
    "tests/browser/on-this-page.spec.mjs",
    "tests/browser/docs-keys.spec.mjs",
    "tests/browser/playground.spec.mjs",
  ],
  "src/ecommerce.css": [COMPONENTS, "tests/browser/playground.spec.mjs"],
};

// Source the manifests do not name, and the component files that exercise it.
const HELPERS = {
  "src/dates.ts": { sources: ["src/calendar.tsx", "src/datepicker.tsx"] },
  "src/chart-core.ts": { sources: ["src/xy-chart.tsx", "src/sparkline.tsx"] },
  "src/charts.ts": {
    sources: ["src/xy-chart.tsx", "src/sparkline.tsx", "src/meter.tsx"],
  },
  "src/data-grid.ts": { sources: ["src/grid.tsx"] },
  "src/table-core.tsx": { sources: ["src/grid.tsx", "src/application.tsx"] },
  "src/image.tsx": {
    sources: ["src/display.tsx", "src/marketing.tsx", "src/ecommerce.tsx"],
  },
  "src/colour.ts": { specs: ["tests/browser/tool-pages.spec.mjs"] },
  "src/email.ts": { specs: ["tests/browser/tool-pages.spec.mjs"] },
  "src/email-components.tsx": { specs: ["tests/browser/tool-pages.spec.mjs"] },
  "src/email-templates.tsx": { specs: ["tests/browser/tool-pages.spec.mjs"] },
  "src/email-theme.ts": { specs: ["tests/browser/tool-pages.spec.mjs"] },
  "src/brand.ts": {
    sources: ["src/foundation.tsx"],
    specs: [
      "tests/browser/theme.spec.mjs",
      "tests/browser/brand-builder.spec.mjs",
      "tests/browser/inverse.spec.mjs",
      "tests/browser/marketing-gaps.spec.mjs",
      "tests/browser/marketing-gaps-contrast.spec.mjs",
      "tests/browser/tool-pages.spec.mjs",
    ],
  },
  "src/index.ts": {
    specs: [
      "tests/browser/playground.spec.mjs",
      "tests/browser/brand-builder.spec.mjs",
      "tests/browser/tool-pages.spec.mjs",
      "tests/browser/theme.spec.mjs",
    ],
  },
};

// Specs do not import these, and a change can affect every component.
const FULL_EXACT = new Set([
  "playwright.config.mjs",
  "playwright.visual.config.mjs",
  "src/tokens.css",
  "src/foundation.css",
  "styles.css",
  "playground/styles.css",
  "package.json",
  "package-lock.json",
  "npm-shrinkwrap.json",
  "src/internal.tsx",
  "src/icons.tsx",
  "src/navigation.tsx",
  "src/heading.ts",
  "scripts/browser-selection.mjs",
  "scripts/run-affected-browser.mjs",
]);

const GREP_SPECS = new Set([COMPONENTS, EXTENDED]);

let manifestEntries;

function entries() {
  if (manifestEntries) return manifestEntries;
  const dir = join(ROOT, "manifests");
  manifestEntries = readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .map((name) => {
      const manifest = JSON.parse(readFileSync(join(dir, name), "utf8"));
      return {
        export: manifest.export,
        source: manifest.source,
        preview: manifest.preview?.source ?? null,
      };
    });
  return manifestEntries;
}

function byName(a, b) {
  return a.localeCompare(b);
}

function full(reason) {
  return { mode: "full", specs: [], components: null, reason };
}

function specsOnly(specs) {
  return { specs: [...new Set(specs)].sort(byName), components: null };
}

function fromComponent(source, names) {
  const specs = new Set([COMPONENTS, ...(EXTRA[source] ?? [])]);
  if (names.some((name) => PHONE.has(name))) specs.add(EXTENDED);
  return {
    specs: [...specs].sort(byName),
    components: [...names].sort(byName),
  };
}

function mapHelper(help) {
  const extra = help.specs ?? [];
  if (!help.sources) return specsOnly(extra);
  const names = [];
  const specs = new Set(extra);
  for (const source of help.sources) {
    const exports = entries()
      .filter((entry) => entry.source === source)
      .map((entry) => entry.export);
    if (exports.length === 0) continue;
    const hit = fromComponent(source, exports);
    names.push(...hit.components);
    for (const spec of hit.specs) specs.add(spec);
  }
  if (names.length === 0) return specsOnly([...specs]);
  return {
    specs: [...specs].sort(byName),
    components: [...new Set(names)].sort(byName),
  };
}

function readManifest(file) {
  try {
    const manifest = JSON.parse(readFileSync(join(ROOT, file), "utf8"));
    if (!manifest.export || !manifest.source) return null;
    return manifest;
  } catch {
    return null;
  }
}

function normalize(file) {
  return String(file).replaceAll("\\", "/").replace(/^\.\//, "");
}

function isMappedSource(file) {
  if (STYLE[file] || HELPERS[file] || EXTRA[file]) return true;
  return entries().some((entry) => entry.source === file);
}

function isFullFile(file) {
  if (FULL_EXACT.has(file)) return true;
  if (file.startsWith(".github/workflows/")) return true;
  if (file.startsWith("tests/support/")) return true;
  if (file.startsWith("tests/browser/fixtures/")) return true;
  if (file.startsWith("tests/fixtures/")) return true;
  if (/^vite\.config\.[^/]+$/.test(file)) return true;
  if (/^tsconfig(?:\.[^/]+)?\.json$/.test(file)) return true;
  if (
    file.startsWith("src/") &&
    /\.(?:tsx?|css)$/.test(file) &&
    !isMappedSource(file)
  )
    return true;
  return false;
}

function mapFile(file) {
  if (/^tests\/browser\/[^/]+\.spec\.mjs$/.test(file)) return specsOnly([file]);
  if (file === "catalog.json") return specsOnly(CATALOG_SPECS);
  if (STYLE[file]) return specsOnly(STYLE[file]);
  if (file.startsWith("playground/")) return specsOnly(PLAYGROUND_SPECS);
  if (HELPERS[file]) return mapHelper(HELPERS[file]);
  if (file.startsWith("manifests/") && file.endsWith(".json")) {
    const manifest = readManifest(file);
    if (!manifest) return specsOnly(CATALOG_SPECS);
    return fromComponent(manifest.source, [manifest.export]);
  }
  if (file.startsWith("previews/")) {
    const match = entries().find((entry) => entry.preview === file);
    if (!match) return specsOnly([COMPONENTS]);
    return fromComponent(match.source, [match.export]);
  }
  if (file.startsWith("src/")) {
    const names = entries()
      .filter((entry) => entry.source === file)
      .map((entry) => entry.export);
    if (names.length === 0) return null;
    return fromComponent(file, names);
  }
  return null;
}

export function isResolvedBase(base) {
  return (
    typeof base === "string" &&
    /^[0-9a-f]{40}$/i.test(base) &&
    !/^0{40}$/i.test(base)
  );
}

export function selectBrowserTests({ changedFiles = [], event, base }) {
  if (event === "workflow_dispatch" || event === "schedule")
    return full(`event ${event}`);
  if (!isResolvedBase(base)) return full("unresolved base");
  const files = [...new Set(changedFiles.map(normalize).filter(Boolean))];
  const shared = files.find(isFullFile);
  if (shared) return full(shared);
  const specs = new Set();
  const components = new Set();
  let matched = false;
  let unscoped = false;
  for (const file of files) {
    const hit = mapFile(file);
    if (!hit) continue;
    matched = true;
    for (const spec of hit.specs) specs.add(spec);
    if (hit.components == null) {
      if (hit.specs.includes(COMPONENTS) || hit.specs.includes(EXTENDED))
        unscoped = true;
    } else {
      for (const name of hit.components) components.add(name);
    }
  }
  if (!matched) {
    return {
      mode: "skip",
      specs: [],
      components: null,
      reason: "no affected browser specs",
    };
  }
  return {
    mode: "partial",
    specs: [...specs].sort(byName),
    components:
      unscoped || components.size === 0 ? null : [...components].sort(byName),
    reason: "mapped specs",
  };
}

export function unionSelection(decision, graphSpecs) {
  if (decision.mode === "full") return decision;
  const specs = [...new Set([...decision.specs, ...graphSpecs])].sort(byName);
  if (specs.length === 0) {
    return {
      mode: "skip",
      specs: [],
      components: null,
      reason: "no affected browser specs",
    };
  }
  const broadens = graphSpecs.some(
    (spec) => spec === COMPONENTS || spec === EXTENDED,
  );
  return {
    mode: "partial",
    specs,
    components: broadens ? null : decision.components,
    reason: decision.reason,
  };
}

export function componentGrep(components) {
  // Grep runs against the file name plus the title ("components.spec.mjs Slider light"),
  // so the export has to be a whole token. That keeps Button off ButtonGroup.
  const names = [...components].sort(
    (a, b) => b.length - a.length || a.localeCompare(b),
  );
  const body = names
    .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");
  return `(?:^|\\s)(?:${body})(?:\\s|$)`;
}

export function parseChangedNames(nameStatus) {
  const files = [];
  for (const line of String(nameStatus).split(/\r?\n/)) {
    if (!line.trim()) continue;
    const parts = line.split("\t");
    const status = parts[0] ?? "";
    if (status.startsWith("R") || status.startsWith("C"))
      files.push(parts[1], parts[2]);
    else files.push(parts[1]);
  }
  return files.filter(Boolean);
}

function addSpec(specs, file) {
  if (!file) return;
  const normalized = String(file).replaceAll("\\", "/");
  const at = normalized.lastIndexOf("tests/browser/");
  if (at >= 0 && normalized.endsWith(".spec.mjs")) {
    specs.add(normalized.slice(at));
    return;
  }
  // Playwright prints paths relative to testDir, which is tests/browser.
  if (/^[^/]+\.spec\.mjs$/.test(normalized))
    specs.add(`tests/browser/${normalized}`);
}

export function parsePlaywrightList(output) {
  const text = String(output).trim();
  const specs = new Set();
  if (text.startsWith("{")) {
    const data = JSON.parse(text);
    const walk = (suite) => {
      for (const spec of suite.specs ?? []) addSpec(specs, spec.file);
      for (const child of suite.suites ?? []) walk(child);
    };
    for (const suite of data.suites ?? []) walk(suite);
    return [...specs].sort(byName);
  }
  for (const match of text.matchAll(
    /\[(?:browser|performance)\] › ([^:\s]+\.spec\.mjs):\d+/g,
  ))
    addSpec(specs, match[1]);
  return [...specs].sort(byName);
}

export function planBrowserRuns(selection, base) {
  if (selection.mode === "full") {
    return {
      log: `Browser tests: full suite (${selection.reason}).`,
      commands: [["npm", "run", "test:browser"]],
    };
  }
  const specs = selection.specs ?? [];
  if (selection.mode === "skip" || specs.length === 0) {
    return {
      log: "Browser tests: no affected specs for this change; skipping the browser suite.",
      commands: [],
    };
  }
  if (selection.mode !== "partial")
    throw new Error(`Unknown browser selection: ${selection.mode}`);
  const components = selection.components;
  const browser = specs.filter((spec) => spec !== PERF);
  const grepped = components?.length
    ? browser.filter((spec) => GREP_SPECS.has(spec))
    : [];
  const open = browser.filter((spec) => !grepped.includes(spec));
  const commands = [];
  if (grepped.length) {
    commands.push([
      "npx",
      "playwright",
      "test",
      "--project=browser",
      ...grepped.sort(byName),
      "--grep",
      componentGrep(components),
    ]);
  }
  if (open.length) {
    commands.push([
      "npx",
      "playwright",
      "test",
      "--project=browser",
      ...open.sort(byName),
    ]);
  }
  if (specs.includes(PERF)) {
    commands.push([
      "npx",
      "playwright",
      "test",
      "--project=performance",
      "--no-deps",
      PERF,
    ]);
  }
  const noun = specs.length === 1 ? "file" : "files";
  const against = base ? ` against ${base}` : "";
  const lines = [
    `Browser tests: partial suite (${specs.length} ${noun})${against}.`,
    ...specs,
  ];
  if (components?.length)
    lines.push(`Catalogue filter: ${components.join(", ")}`);
  return { log: lines.join("\n"), commands };
}
