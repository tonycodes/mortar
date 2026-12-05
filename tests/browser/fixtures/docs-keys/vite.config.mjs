import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "../../../..");

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Each fixture needs its own dependency cache. They all resolve to the
  // repository's node_modules/.vite by default, and fixture servers run in
  // parallel workers: one server re-optimizing that shared cache makes the
  // others answer 504 "Outdated Optimize Dep", and their page never renders.
  cacheDir: resolve(repo, "node_modules/.vite-fixtures", basename(here)),
  server: {
    host: "127.0.0.1",
    strictPort: true,
    fs: { allow: [repo] },
  },
});
