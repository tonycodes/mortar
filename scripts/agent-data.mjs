// Build-time data for the `mortar` CLI and MCP server (bin/mortar.mjs). The CLI
// has no runtime dependencies, so everything that needs the TypeScript parser is
// computed here, during `npm run build`, into dist/agent-data.json:
//   - each component's example JSX (extracted from previews/ via scripts/examples.mjs)
//   - the kit taxonomy (data/taxonomy.json) and page templates (data/templates.json)
//   - the package's value and type exports, and the email entry's
//   - every prop name each component accepts, including inherited DOM attributes
//   - the kit's `m-*` class names and source file hashes, for the application audit
// catalog.json and the shipped docs are read at runtime, so the CLI always
// describes the installed version.
import { COMPONENT_ENTRIES } from "./entries.mjs";
// TypeScript 6 under an alias: TypeScript 7, which builds the kit, has no
// JavaScript compiler API. See .github/dependabot.yml.
import ts from "typescript-api";
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import { buildExamples } from "./examples.mjs";
import { componentApi } from "./api.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const parse = (file) =>
  ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );

/** Value and type names exported from an entry point (src/index.ts by default). */
export function packageExports(root = ROOT, entry = "src/index.ts") {
  const values = new Set();
  const types = new Set();
  for (const statement of parse(resolve(root, entry)).statements) {
    if (
      !ts.isExportDeclaration(statement) ||
      !statement.exportClause ||
      !ts.isNamedExports(statement.exportClause)
    )
      continue;
    for (const element of statement.exportClause.elements)
      (statement.isTypeOnly || element.isTypeOnly ? types : values).add(
        element.name.text,
      );
  }
  return { values: [...values].sort(), types: [...types].sort() };
}

/** Page templates: id, title, description, kind and components (data/templates.json). */
export function pageTemplates(root = ROOT) {
  return JSON.parse(readFileSync(resolve(root, "data/templates.json"), "utf8"));
}

/** Every `m-*` class the kit's styles define. */
export function kitClasses(root = ROOT) {
  const classes = new Set();
  for (const file of readdirSync(resolve(root, "src")))
    if (file.endsWith(".css"))
      for (const [, name] of readFileSync(
        resolve(root, "src", file),
        "utf8",
      ).matchAll(/\.(m-[a-z][a-z0-9-]*)/g))
        classes.add(name);
  return [...classes].sort();
}

export function agentData(root = ROOT) {
  const catalog = JSON.parse(
    readFileSync(resolve(root, "catalog.json"), "utf8"),
  );
  const { components } = catalog;
  const { examples } = buildExamples(root, components);
  const api = componentApi(root, components);
  // Inherited prop names repeat across components (div, button, input …), so
  // each distinct set is stored once.
  const inheritedSets = [];
  const setIndex = new Map();
  const inherited = {};
  for (const c of components) {
    const entry = api.get(c.id);
    if (!entry) continue;
    const names = [...entry.accepts].filter((n) => !(n in entry.props)).sort();
    if (!names.length) continue;
    const key = names.join(" ");
    if (!setIndex.has(key)) {
      setIndex.set(key, inheritedSets.length);
      inheritedSets.push(names);
    }
    inherited[c.export] = setIndex.get(key);
  }
  const hashes = {};
  for (const file of readdirSync(resolve(root, "src")).sort())
    hashes[
      createHash("sha256")
        .update(readFileSync(resolve(root, "src", file)))
        .digest("hex")
    ] = `src/${file}`;
  return {
    schemaVersion: 1,
    version: catalog.version,
    taxonomy: JSON.parse(
      readFileSync(resolve(root, "data/taxonomy.json"), "utf8"),
    ),
    templates: pageTemplates(root),
    exports: packageExports(root),
    // @tonycodes-ui/mortar/email, for the audit's import checks.
    emailExports: packageExports(root, "src/email.ts"),
    // Component subpath entries (scripts/entries.mjs), keyed by subpath.
    entryExports: Object.fromEntries(
      Object.entries(COMPONENT_ENTRIES)
        .filter(([specifier]) => specifier.includes("/mortar/"))
        .map(([specifier, entry]) => [
          specifier.slice(specifier.indexOf("/mortar/") + "/mortar".length),
          packageExports(root, entry),
        ]),
    ),
    examples,
    inherited,
    inheritedSets,
    classes: kitClasses(root),
    sourceHashes: hashes,
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const out = join(ROOT, "dist", "agent-data.json");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(agentData()) + "\n");
  console.log(`Wrote ${out}`);
}
