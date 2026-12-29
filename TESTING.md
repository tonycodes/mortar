# Component test contract

Mortar tests observable behaviour, not a line-coverage percentage. Everything here runs locally in Node with `happy-dom` — no headless browser, Playwright binary, or service account is required.

```sh
npm ci
npm run check
npm run test:fast
```

`npm run check` verifies Prettier formatting, builds `dist` and `dist/agent-data.json`, validates all manifests against `catalog.json`, and runs the full `node --test tests/*.test.mjs` suite (including `happy-dom` interaction and spec-renderer tests). `npm run test:fast` runs the sub-second spec and DOM interaction suites while iterating.

`npm run check` never rewrites the catalogue: drift fails M007 (a source or preview fingerprint changed) or M008 (the catalogue no longer matches the manifests). Review the change that caused it, then run `npm run catalog`. It regenerates catalog.json and prints which components' fingerprints and contracts changed, so you can confirm the list matches what you meant to change. Formatting source after regeneration requires regenerating again. Never regenerate first: that accepts drift without looking at it.

`npm test` builds `dist` and runs the node tests. They import the built package, so a single file run with `node --test` refuses a `dist` older than `src` (tests/support/render.mjs).

## Manifests and the catalogue

Manifests hold only the hand-written contract. `npm run catalog` generates the rest into catalog.json, so a shared change never rewrites every manifest:

- `version`: the package version, on the catalogue and on every entry.
- `integrity`: separate source and preview hashes of the local import closures; source identity also includes shared styles. They identify changes, not approval or a security signature.
- `contract.propTypes`: for every prop the component itself declares (inherited DOM attributes are omitted), `{ type, required, default? }` from the TypeScript checker. Literal unions and aliases such as `Tone` are expanded and sorted. `contract.props` stays the human-readable description; `tests/manifest-props.test.mjs` fails when a declared prop is undocumented, a documented prop does not exist, or a documented union or prop kind differs from TypeScript.
- `capabilities`: `theme` and the kit for every component, `keyboard` when it has a registered interaction probe and `responsive` for the composite profile, plus what the manifest declares from the closed vocabulary in `scripts/test-contract.mjs` (`action`, `input`, `validation`, `form`, `navigation`, `status`, `summary`, `table`, and `keyboard` or `responsive` where they are not already derived). Declaring a derived or unknown capability fails M006.
- `provenance`: `{ kitId, exampleId }`, derived from `kitId`.

`contract.dependencies` stays hand-written but must list exactly the catalogue components the source renders, following local helpers and contexts that require a provider (M010).

Catalogue shape changes for consumers that read only catalog.json, such as agent tooling and indexers: `contract.propTypes` is new; `contract.states` is removed (it was the same five labels on every component; tested scenarios are `testing.states`); `provenance.sourceDigest` is removed (it was never read); `capabilities` is now complete and ordered (`theme`, kit, then vocabulary order). Every other field keeps its meaning.

## Every component

Each manifest has a `testing` contract. `target` identifies actual rendered component content inside the preview root, not the catalogue controls. Overlay targets initially identify their opener; the mandatory overlay probe then requires an open dialog. The playground resolves the manifest's exact preview path. A missing component, empty fixture, fallback notice, console error or JavaScript exception fails the harness.

Modal's contract, for example:

```json
{
  "testing": {
    "profile": "overlay",
    "target": ".m-button",
    "probe": "dialog",
    "states": []
  }
}
```

| Profile   | Required execution                                                                                             |
| --------- | -------------------------------------------------------------------------------------------------------------- |
| display   | Actual component rendering and scoped plus whole-page axe checks, light and dark                               |
| control   | Display checks plus a registered behaviour probe                                                               |
| overlay   | Display checks plus keyboard/pointer opening, open-dialog axe, focus containment and return, dismissal         |
| composite | Display checks plus mobile/desktop page-overflow checks; registered navigation/behaviour probe when applicable |

Profiles are reviewed classifications, not an automatic proof that an API has no other states. All public component exports have profiles. The registered probe mapping in `scripts/test-contract.mjs` prevents existing interactive components being downgraded to display-only coverage. A new interactive export needs a probe in that mapping and a corresponding implementation in `tests/support/probes.mjs`. Probe implementations contain real assertions of visible state, input values, callbacks or focus; a prose promise or a test name is insufficient.

State fixtures exercise the scenarios a manifest declares in `testing.states`, chosen from the closed list in `scripts/test-contract.mjs`: `disabled`, `loading`, `error`, `empty`, `long`, `success`, `surface`, `inverse`, `coming-soon`, `duplicate-links`, `heading-3`, `scope-container` and `controlled`. ConfirmDialog, for example, declares `loading` and `long`. Every state has a registered browser assertion (`tests/support/states.mjs`, checked by `tests/test-contract.test.mjs`); a declared state without one fails. SignInPanel maps its submitting status to the loading fixture; the suite checks disabled submission, validation errors and an accessible success announcement. Inverse sections additionally check pressed-button and selected-icon contrast for both brands and appearances. New or changed public states must be added to the manifest, fixture and test assertions in the same PR. Existing state coverage is deliberately incremental: it is not a claim of exhaustive coverage of every optional prop. Bug fixes require a reproducing regression test. Reviewers should check state omissions and classifications as carefully as implementation code.

## Interaction and spec tests

`tests/interactions.test.mjs` runs DOM interaction tests in `happy-dom` for controls, overlays, focus return, keyboard navigation and shells without launching a browser. `tests/spec.test.mjs` verifies the declarative `@tonycodes-ui/mortar/spec` `SurfaceRenderer`, RFC 6901 JSON pointers, action dispatch and validation. Both run as part of `npm run check` and on their own via `npm run test:fast`.

## Kanban effects, bundling and the changelog

These run in `npm run check`, except the changelog check, which is its own step on every pull request:

- `tests/kanban-motion.test.mjs`: the glide, the WebGL effects and the idle loop. `tests/support/kanban-board.mjs` is a layout model on a clock the test moves: it answers `getBoundingClientRect`, scroll offsets, canvas sizes and running `transform` transitions as a browser would. Scenes are real Three.js; only `WebGLRenderer` is faked. An animation the model can't read, such as `element.animate()`, needs adding there first.
- `tests/kanban-a11y.test.mjs`: axe-core on the board, plus a Mortar rule that an active assignee's dot is also said in words. axe skips decorative markup, so it has no such rule. Colour contrast is off: it needs a browser.
- `tests/kanban-bundle.test.mjs`: `vite build` of `tests/fixtures/kanban-fx-app`, with and without `three` installed.
- `node scripts/check-changelog.mjs --base origin/main`: fails when `src/` changed and `CHANGELOG.md` has no new or reworded entry under `## Unreleased`.

## Solo-maintainer review

Required CI is the automatic merge gate. The repository does not require a second GitHub reviewer: the owner reviews and authorizes merging. Agents may prepare PRs and evidence, but cannot approve themselves or merge without explicit owner instruction. Baseline changes, waivers, policy changes, API removals and release publication remain maintainer decisions. No waiver mechanism is implemented in this test contract; missing obligations fail.
