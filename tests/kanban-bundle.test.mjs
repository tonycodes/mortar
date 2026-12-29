// Builds a consumer app with Vite, with and without the optional `three` peer.
// A dynamic import Vite can't analyse builds without an error but leaves the
// effects out of the bundle, so they silently never load (#386).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, symlink } from "node:fs/promises";
import { readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createLogger, createServer } from "vite";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const UNANALYSED = /cannot be (?:statically )?analy[sz]ed/i;
const VITE = join(ROOT, "node_modules/vite/bin/vite.js");

/**
 * Runs `vite build` on the fixture in its own folder. Mortar is copied there,
 * not linked, so its imports resolve from the app's node_modules as they do
 * after an npm install, and not from this repository's.
 */
async function buildApp(t, { three }) {
  const app = await mkdtemp(join(tmpdir(), "mortar-kanban-fx-"));
  t.after(() => rm(app, { recursive: true, force: true }));
  await cp(join(ROOT, "tests/fixtures/kanban-fx-app"), app, {
    recursive: true,
  });
  const modules = join(app, "node_modules");
  const mortar = join(modules, "@tonycodes-ui/mortar");
  await mkdir(mortar, { recursive: true });
  for (const path of ["package.json", "dist"])
    await cp(join(ROOT, path), join(mortar, path), { recursive: true });
  for (const name of readdirSync(join(ROOT, "node_modules")))
    if (
      !name.startsWith(".") &&
      name !== "@tonycodes-ui" &&
      (three || name !== "three")
    )
      await symlink(join(ROOT, "node_modules", name), join(modules, name));

  const run = spawnSync(process.execPath, [VITE, "build", "--manifest"], {
    cwd: app,
    encoding: "utf8",
    env: { ...process.env, TZ: "UTC", NO_COLOR: "1", NODE_ENV: "production" },
  });
  const output = `${run.stdout}\n${run.stderr}`;
  assert.equal(run.status, 0, `vite build failed:\n${output}`);
  assert.doesNotMatch(
    output,
    UNANALYSED,
    "Vite can't analyse a dynamic import, so it leaves the module out",
  );
  const manifest = JSON.parse(
    await readFile(join(app, "dist/.vite/manifest.json"), "utf8"),
  );
  const chunks = await Promise.all(
    Object.entries(manifest).map(async ([key, chunk]) => ({
      key,
      ...chunk,
      code: await readFile(join(app, "dist", chunk.file), "utf8"),
    })),
  );
  const entry = chunks.find((chunk) => chunk.isEntry);
  assert.ok(entry, "the app's entry chunk is built");
  return { chunks, entry };
}

const hasThree = (chunk) => /WebGLRenderer: /.test(chunk.code);

test("with three installed, vite build emits the effects as a lazy chunk", async (t) => {
  const { chunks, entry } = await buildApp(t, { three: true });
  const effects = chunks.filter(hasThree);
  assert.ok(effects.length > 0, "no chunk contains Three.js");
  assert.ok(!hasThree(entry), "Three.js stays out of the entry chunk");
  assert.ok(
    effects.some((chunk) => chunk.isDynamicEntry),
    "Three.js is loaded on demand",
  );
  const reachable = new Set();
  const visit = (key) => {
    if (reachable.has(key)) return;
    reachable.add(key);
    const chunk = chunks.find((item) => item.key === key);
    [...(chunk?.imports ?? []), ...(chunk?.dynamicImports ?? [])].forEach(
      visit,
    );
  };
  visit(entry.key);
  assert.ok(
    effects.some((chunk) => reachable.has(chunk.key)),
    "the app can load the Three.js chunk",
  );
});

test("without three installed, the same app still builds and ships no Three.js", async (t) => {
  const { chunks } = await buildApp(t, { three: false });
  assert.deepEqual(
    chunks.filter(hasThree).map((chunk) => chunk.file),
    [],
  );
});

// Vite 8 prints this warning from its dev server, not from `vite build`, and
// only for files outside node_modules, so ask the dev server about dist itself.
test("Vite can analyse the dynamic imports in the effects entry point", async (t) => {
  const warnings = [];
  const customLogger = createLogger("silent");
  customLogger.warn = (message) => warnings.push(message);
  const cacheDir = await mkdtemp(join(tmpdir(), "mortar-vite-cache-"));
  const server = await createServer({
    root: ROOT,
    configFile: false,
    cacheDir,
    customLogger,
    appType: "custom",
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  t.after(async () => {
    await server.close();
    await rm(cacheDir, { recursive: true, force: true });
  });
  const pkg = JSON.parse(await readFile(join(ROOT, "package.json"), "utf8"));
  const entry = pkg.exports["./kanban-fx"]?.import;
  assert.ok(entry, "package.json exports ./kanban-fx");
  const result = await server.transformRequest(entry.replace(/^\./, ""));
  assert.match(result.code, /\bimport\(/, "the entry loads Three.js on demand");
  assert.deepEqual(
    warnings.filter((message) => UNANALYSED.test(message)),
    [],
  );
});
