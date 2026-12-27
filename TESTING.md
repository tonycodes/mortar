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

Profiles are reviewed classifications, not an automatic proof that an API has no other states. All public component exports have profiles. The registered probe mapping in `scripts/test-contract.mjs` prevents existing interactive components being downgraded to display-only coverage. A new interactive export needs a probe in that mapping and corresponding DOM assertions in the `happy-dom` test suites (`tests/interactions.test.mjs`, `tests/overlay-interactions.test.mjs`, `tests/control-interactions.test.mjs`). Assertions check visible state, input values, callbacks or focus; a prose promise or a test name is insufficient.

State fixtures exercise the scenarios a manifest declares in `testing.states`, chosen from the closed list in `scripts/test-contract.mjs`: `disabled`, `loading`, `error`, `empty`, `long`, `success`, `surface`, `inverse`, `coming-soon`, `duplicate-links`, `heading-3`, `scope-container` and `controlled`. ConfirmDialog, for example, declares `loading` and `long`. The contract validator (`tests/test-contract.test.mjs`) rejects unknown or duplicate scenarios. SignInPanel maps its submitting status to the loading fixture; the suite checks disabled submission, validation errors and an accessible success announcement. New or changed public states must be added to the manifest, fixture and test assertions in the same PR. Existing state coverage is deliberately incremental: it is not a claim of exhaustive coverage of every optional prop. Bug fixes require a reproducing regression test. Reviewers should check state omissions and classifications as carefully as implementation code.

## Interaction and spec tests

- `tests/support/dom.mjs`: shared `happy-dom` harness (bootstraps DOM globals before importing `react-dom/client` and `@headlessui/react` via `dist/index.js`).
- `tests/interactions.test.mjs`: DOM interaction tests for core controls, navigation and shells (`AppSwitcher`, `Button`, `DocsShell`, `LiveStage`, `MagicLinkForm`, `StatusStepper`, `ThemeProvider`, `Timeline`).
- `tests/overlay-interactions.test.mjs`: DOM interaction tests for all 7 overlay components (`Modal`, `ConfirmDialog`, `SlideOver`, `CommandPalette`, `SearchDialog`, `SearchTrigger`, `ProductQuickView`).
- `tests/control-interactions.test.mjs`: DOM interaction and behavioral tests for controls (`Accordion`, `AppearanceControl`, `DatePicker`, `DateRangePicker`, `FileUpload`, `MultiSelect`, `NumberInput`, `Popover`, `Rating`, `Slider`, `TimeSlots`, `Tooltip`, `PageFeedback`, `Carousel`) and display/composite exports (`CatalogGallery`, `ComponentPreview`, `EcosystemSection`, `FileTree`, `ProviderIcon`, `Skeleton`).
- `tests/foundation-interactions.test.mjs`: DOM interaction tests for the remaining 35 foundation exports.
- `tests/application-interactions.test.mjs`: DOM interaction tests for the remaining 41 application exports (including `@tonycodes-ui/mortar/charts` and `@tonycodes-ui/mortar/data-grid`).
- `tests/marketing-interactions.test.mjs`: DOM interaction tests for the remaining 28 marketing exports.
- `tests/docs-ecommerce-interactions.test.mjs`: DOM interaction tests for the remaining 8 docs and 8 ecommerce exports.
- `tests/spec.test.mjs`: verifies the declarative `@tonycodes-ui/mortar/spec` `SurfaceRenderer`, RFC 6901 JSON pointers, action dispatch and validation.

All of these run automatically as part of `npm run check` (`node --test tests/*.test.mjs`).

## Solo-maintainer review

Required CI is the automatic merge gate. The repository does not require a second GitHub reviewer: the owner reviews and authorizes merging. Agents may prepare PRs and evidence, but cannot approve themselves or merge without explicit owner instruction. Baseline changes, waivers, policy changes, API removals and release publication remain maintainer decisions. No waiver mechanism is implemented in this test contract; missing obligations fail.
