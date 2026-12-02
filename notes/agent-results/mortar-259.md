# Mortar #259 — foundation safe-area utilities

## PR

- URL: https://github.com/tonywritescode/mortar/pull/265
- Branch: `cursor/safe-area-utilities-d4ac` into `main`
- Implementation SHA: `eee21a1a9d84822da1b6de4916fa4137806362a6`
- Head SHA when the PR was opened: `3b6e9a4e1e3a1bb1fc9ba25c24e0724170efe8b8`
- Head SHA that records this URL: `722b19fcf7d1dcb7a0124a471e2c23dc63abf07a`

Closes #259. Tracking issue: https://github.com/tonywritescode/mortar/issues/261

## What shipped

- Tokens `--m-safe-top`, `--m-safe-right`, `--m-safe-bottom`, `--m-safe-left` are `env(safe-area-inset-*, 0px)`.
- Classes `.m-safe-area-t`, `.m-safe-area-r`, `.m-safe-area-b`, `.m-safe-area-l` pad that edge through the token (0px fallback). `box-sizing: border-box` so a full-width bar does not overflow.
- `.m-safe-area-standalone` pads the top only inside `@media (display-mode: standalone)`.
- `SafeArea` (`edges`, default every edge; `standalone`; `as`; `className`) applies those classes. Exported from the package entry. Catalogued under Foundation › Layout, with a preview.
- Bottom `Banner` uses `var(--m-safe-bottom, 0px)` and no longer calls `env(safe-area-inset-bottom)`.
- Playground viewport meta includes `viewport-fit=cover`. Documented under Scales in `docs/theming.md`.

## Test results

- `npm run check`: pass. Format, `tsc`, catalogue check (140 components), 578 node tests, playground build.
- New unit tests in `tests/safe-area.test.mjs`: written first and failed (missing tokens, missing Safe area section, marketing still called `env()`, `SafeArea` was undefined), then passed.
- `npm run test:browser`: 613 passed, 3 failed, 2 did not run in that invocation. Safe-area specs passed, including notched insets (Chromium `Emulation.setSafeAreaInsetsOverride` reports real `env()` values), zero insets, side insets, light and dark, reduced motion, the standalone modifier staying at 0 in a browser tab while the always-on top utility is 47px, the bottom banner offset, and `viewport-fit=cover`. `components.spec` SafeArea light/dark (axe) passed. DataGrid performance (`--project performance --no-deps`): 2 passed.
- The 3 browser failures are `tests/browser/render-audit.spec.mjs` overflow checks. The fixture HTML does not load Mortar CSS. Two default inputs are 205px wide, so a row is 36px past a 390px viewport (textarea case is 11px). Reproduced with a page that does not include these changes. Main's contribution checks were green on `4323536756a008f7bae3f5b02932fc62c93dbd97`; this environment's default input width differs.
- `npm run test:visual`: 70 failed, including email templates that do not use the new CSS. Button text differs from the committed baselines by thousands of pixels (max channel delta 255) on this machine. Switching fontconfig between Noto Sans, Liberation Sans, and DejaVu Sans did not change that diff. The new safe-area baselines (`tests/visual/baselines/linux/safe-area-light.png` and `safe-area-dark.png`) were captured here at 390×844 with simulated insets (47px top, 34px bottom), light and dark. CI's Ubuntu 24.04 font rasteriser may not match them.

## Hive

Scope `tonywritescode/mortar`, index revision `4323536756a008f7bae3f5b02932fc62c93dbd97` (2026-12-01). Repo status ready.

Before implementation:

- `get_minimal_context`: 2510 nodes, 29201 edges, 350 files. Communities: tests-order, src-props, cli-blank.
- `semantic_search_nodes` for safe-area / foundation utilities: 0 nodes. Search covers names and signatures, not CSS source.
- `get_architecture_overview`: 62 communities, 661 cross-community edges.
- `get_impact_radius` on foundation, marketing, tokens, and the package entry: shared CSS is in every component fingerprint, so a style change rewrites the catalogue hashes.

Before the PR:

- `get_minimal_context`: same graph, risk low (0.00). Flows named were email templates (graph neighbours, not callers of the new utility).
- `get_impact_radius` on the eight source files: 26 nodes directly changed, 82 nodes within one hop, 36 additional files, risk high. Named entities were CheckEmailTemplate, ResendButton, SignInForm, SignUpTemplate, and Sample — neighbours of shared layout, not a safe-area call graph (there was none).
- `get_pull_request_assessment` for PR 265, called immediately after it was opened, returned `no_pull_request`. Hive had not indexed the new pull request yet.

## Caveats

- Chromium accepts `Emulation.setEmulatedMedia` `display-mode: standalone` and then ignores it (`matchMedia` stays false). The installed-app branch is covered by the CSS unit test and by the browser assertion that the modifier adds no padding in a browser tab while `.m-safe-area-t` does. A future Chromium that honours the feature takes the positive assertion already in the spec.
- Local golden screenshots and the render-audit overflow checks do not match this machine. They are not regressions from the safe-area rules.
- Catalogue fingerprints changed for every component because shared CSS is part of each source hash, plus the layout previews that share `LayoutFixture.tsx`. `npm run catalog` listed `mortar-safe-area` as the only new contract.
- `package.json` version, release workflows, and publish scripts were not changed. Not merged.

## Open questions

- Should Ordernow's sticky header use `standalone` (pad only when installed) or `.m-safe-area-t` (pad whenever the device reports a top inset, including Safari with `viewport-fit=cover`)? The kit ships both. Ordernow's current rule is the standalone one.
- If CI rejects the new safe-area baselines on font rasterisation, regenerate them from the contribution-check artifact rather than from this machine.
