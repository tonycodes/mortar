# Mortar #260 PrintRoot

## PR

- URL: https://github.com/tonywritescode/mortar/pull/264
- Head SHA: `21ce8a29b275ac3a2a9224d1de0790c4ba6f892e`
- URL commit: `b8ebc9e6cfeb6cd092fe3724cb87e2e767d021d2`
- Implementation commit: `771bf56e6a25b7de3310dd1a91fc8315f5425f3a`
- Results note commit: `233a023a5381cbd5519d8ff372d15e6860466c3c`
- Branch: `cursor/print-root-6e93`
- Base: `main`
- Closes #260. Tracking issue: #261. Not merged.

## What shipped

`PrintRoot` (Foundation › Layout), exported from `@tonycodes-ui/mortar`.

On screen it is an ordinary flow container. Under `@media print`, each active root is portalled to `document.body` so an overflow container cannot clip it, the rest of the body is hidden, and the region uses light paper and dark ink in both appearances. `pageSize` sets `@page` size (`A4`, `80mm`, `A4 portrait`, `80mm 200mm`, `Letter`); any other string is ignored. `active` defaults to true. When several roots are mounted, set `active={false}` on the ones that should not print. Active roots print in document order, and the last `pageSize` wins.

The playground example is an AppShell around a guest receipt (`Prose` + `Table`, `pageSize="80mm"`), an inactive kitchen copy, and a toast.

## Test results

- `npm run check`: pass (format, build, catalogue check, node tests, playground build). Catalogue contract change is `mortar-print-root` (new). Fingerprints of existing components moved because `src/foundation.css` is part of the shared source hash.
- `node --test tests/print-root.test.mjs`: 4 passed (markup, inactive root, page size sanitising, print CSS scoped to `@media print`).
- `npx playwright test tests/browser/print-root.spec.mjs --project browser`: 5 passed. Screen keeps the shell, toast and both regions in normal flow. Print at A4 (794×1123) and 80mm (302×900), light and dark: shell, toast, kitchen copy and the playground heading are hidden; the receipt and table are visible; paper channels are above 240; ink contrast is at least 4.5:1; table cells are not clipped; the injected rule is `@page { size: 80mm; }`.
- `PrintRoot` light and dark in `tests/browser/components.spec.mjs`: passed (axe and render) inside the full browser run.
- `npm run test:browser`: 610 passed, 3 failed, 2 did not run in that invocation. The 3 failures are `tests/browser/render-audit.spec.mjs` (`render-overflow`: a 390px fixture page reported 36px too wide). Those fixtures do not load PrintRoot or `foundation.css`; they failed after Playwright's `--with-deps` install added system fonts on this machine. Re-ran the 2 skipped DataGrid performance tests with `--project performance --no-deps`: 2 passed (100,000-row scroll budget, and virtual row positions).
- `npm run test:visual`: the 4 new PrintRoot print screenshots were written and then passed (`print-root-{light,dark}-{A4,80mm}.png`). The existing Linux baselines failed in this environment at about 0.02 of pixels, on glyph edges only (AppShell diff is text antialiasing, not layout). Print CSS is inside `@media print`, so those screen baselines were not retargeted. They were not updated.

## Hive

Scope `tonywritescode/mortar`. Index revision `4323536756a008f7bae3f5b02932fc62c93dbd97` (2026-12-01), status ready. The index does not contain this branch, so `src/print.tsx` is not a graph node.

Before implementation:

- `get_repo`: indexed, connection active, no error.
- `semantic_search_nodes` for a print primitive: 0 nodes.
- `get_minimal_context`: 2510 nodes, 29201 edges, 350 files. Communities: tests-order, src-props, cli-blank.
- `get_architecture_overview`: 62 communities. Component source lives in `src-props`, previews in `previews-preview`.
- `query_graph` importers of `src/layout.tsx`: `src/application.tsx`, `src/auth.tsx`, `src/docs.tsx`, `src/marketing-sections.tsx`, `src/marketing.tsx`.
- `get_impact_radius` on `src/index.ts` and `src/foundation.css`: 29 nodes directly in those files, 357 nodes within 2 hops, 167 files. Expected for the package entry and shared CSS.
- `detect_changes` before any edit: risk 0.00, no function changes.

Before opening the PR:

- `detect_changes` on the 12 changed paths: risk 0.30, 0 affected flows. The only functions it scored are pre-existing helpers in `tests/component-marker.test.mjs` (`noop`, `onChange`, `opening`). It reported those two helpers as test gaps. It did not see `PrintRoot` because that file is not in the index.
- `get_impact_radius` (depth 1) on `src/print.tsx`, `src/foundation.css`, `src/index.ts`: 1 changed node (`src/index.ts`), 25 impacted files, all importers of the package entry (playground, previews, browser fixtures).
- `get_pull_request_assessment` for PR 264: `no_pull_request`. Hive said it tracks pull requests on GitHub App repositories only, and no open pull request matched. There were no `must` actions to apply.

## Caveats

- Printing depends on `matchMedia("print")` so the root can move to `document.body`. CSS still hides non-root content when an active root is in the tree. Playwright `emulateMedia({ media: "print" })` does fire that listener here.
- In dark mode the paper colour is the inverse paper token. Its unset fallback in `tokens.css` is `#f5f5f7`, not `#ffffff` (the light `--m-paper` fallback). Ink stays dark and contrast stays above 4.5:1. A brand that sets `--m-brand-l-paper` uses that colour for both.
- Several active roots all print, in document order, each at least one viewport tall. They do not stack on top of each other.
- `pageSize` is validated and ignored when it is not a page size, so it cannot inject CSS. An inactive root does not emit `@page`.
- Shared-style fingerprints in `catalog.json` changed for every component because the print rules live in `src/foundation.css`.
- Existing visual baselines were not refreshed. CI's Ubuntu image should still match them. The new print baselines were captured on this machine after extra fonts were installed, so CI may ask for a small pixel update if its font rasteriser differs.
- Not merged. A merge to `main` would publish the next npm version. `package.json` version, release workflows and scripts were not edited.

## Open questions

- Should two active roots print one after another (what this does), or should only the last mounted root print?
- Should dark-mode print use pure white instead of the inverse paper fallback `#f5f5f7`?
- Ordernow still has `.receipt-print-root` in `client/src/index.css`. Replacing those call sites waits on a published npm release newer than 0.36.0 (#261).
