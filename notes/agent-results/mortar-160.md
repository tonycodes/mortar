# Mortar #160 — Modal description and ReactNode title

## PR

- PR URL: https://github.com/tonywritescode/mortar/pull/263
- Feature commit: `8f5bc270a1287b142a6580f88bb65ae4cfa0c02b`
- Notes commit: `efcadb73a4b1bf80f3b232cbdca1c92b1921850d`
- Branch: `cursor/modal-description-subtitle-bde9`
- Base: `main`
- Not merged. A merge to `main` would publish an npm release.

`efcadb7` adds this notes file on top of the feature commit. A later commit only records that hash in this paragraph; the code under review is `8f5bc27`.

## What changed

`Modal` `title` is a `ReactNode`. A string title still works. A node title (badge or short meta) is still the accessible name through `aria-labelledby`, on the page portal and on `portal="contained"`.

`description` is the subtitle under the title. It is phrasing content, rendered in a paragraph, and linked with `aria-describedby` in both portals. Omitting it leaves the previous heading markup. `size` is unchanged.

ConfirmDialog already had `description` and does not render `Modal`. Its props are unchanged. The overlay probe now checks that dialog's accessible description. `DialogFrame` takes an optional `describedBy`, used only by a contained Modal.

## Test results

`npm run check` passed after `npm run catalog`: format, `tsc`, catalogue, 572 node tests, playground build.

`npm run test:browser` (`MORTAR_PLAYGROUND_PREBUILT=1`, playground built by that check): first run 602 passed, 5 failed, 2 not run (performance depends on a green browser project).

Rerun of the five:

- `portalled overlays keep a dark container's theme and focus ring` — passed (fixture server was still compiling on the first run)
- `CallToAction surface button contrast light neutral` — passed (same)
- three `render-audit` cases still fail with `render-overflow` (clean control row 36px wider than 390px; textarea row 11px wider). Those HTML fixtures do not load Mortar CSS.

Performance project (`--project performance --no-deps`): 2 passed.

The new test passed: `a modal keeps an accessible name for a string or node title and describes its subtitle (#160)`. Modal light/dark and ProductQuickView light/dark passed in the full sweep.

`npm run test:visual`: 70 failed. Every golden, including Button, Tabs and the email templates, differs by about 0.02 of pixels (tolerance 0.002). Diffs are glyph edges. ConfirmDialog's markup did not change. This environment's font rasterization does not match the Linux baselines. Baselines were not updated.

## Hive

Scope `tonywritescode/mortar`. Index status ready. Indexed revision `4323536756a008f7bae3f5b02932fc62c93dbd97` (still `main`; this branch is not in the graph).

Before implementation and again before the PR, `callers_of src/primitives.tsx::Modal` (5):

- `playground/brand-builder.tsx::Sample` line 676 — string title
- `previews/Fixture.tsx::PreviewCase` line 391 — preview now passes a node title and a description
- `src/ecommerce.tsx::ProductQuickView` line 620 — string `product.name`, `size="lg"`
- `tests/browser/fixtures/controls/main.tsx::ContainedModalCase` line 144 — string title, `portal="contained"`
- `tests/browser/fixtures/controls/main.tsx::Overlays` line 132 — string title

`callers_of src/feedback.tsx::ConfirmDialog` (2): `previews/ExtendedFixture.tsx::ExtendedCase` line 183, `previews/StateFixture.tsx::StateFixture` line 343. ConfirmDialog calls `DialogFrame`, not `Modal`.

`callers_of src/internal.tsx::DialogFrame`: ConfirmDialog, MobileNavDialog, MarketingHeader, Modal, CommandPalette, SlideOver.

`get_impact_radius` on `src/primitives.tsx`, `src/internal.tsx`, `src/overlays.css`, `previews/Fixture.tsx`, `manifests/mortar-modal.json`: 78 nodes directly changed, 449 nodes within 2 hops, 194 files. That radius is the shared primitive, dialog frame and overlay stylesheet. `npm run catalog` reported a contract change only for `mortar-modal`. Every component fingerprint moved because a source digest includes all of `src/*.css`.

`get_pull_request_assessment` for PR 263 and for the branch returned `no_pull_request`: Hive said it tracks pull requests on GitHub App repositories only, and no open pull request matched.

## Caveats

- The FAQ key and heading-level part of issue #160 is not changed. The PR still says `Closes #160`, as requested. A maintainer who wants that FAQ work to stay open should not treat this PR as covering it.
- `description` is a phrasing slot (a paragraph). Block elements inside it are invalid HTML. `mortar audit` will report them once this catalogue is what the CLI loads.
- SlideOver's contained description still does not set `aria-describedby`. Only Modal uses the new `describedBy` argument.
- Hive's graph does not yet include `ModalDescriptionCase`.
- Visual baselines were not regenerated. Updating them here would record this machine's font rendering, not a Modal layout change.
- The three `render-overflow` failures look environmental (default input and textarea widths at 390px) and are unrelated to Modal.

## Open questions

- Should `Closes #160` stay, given the FAQ remainder on the original issue?
- Should SlideOver's contained description get the same `aria-describedby` wiring?
- Ordernow's wrapper prop is named `subtitle`. Mortar's slot is `description`, matching SlideOver and ConfirmDialog. The wrapper would pass `description={subtitle}`.
