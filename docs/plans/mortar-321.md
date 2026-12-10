# #321: Kanban, a board of labelled columns of item cards

Status: plan approved by Ray on 10 Dec 2026, and implemented.

## Ray's decisions

1. A: every title stays in the tab order, and the arrow keys are an accelerator.
   2–7. As recommended below.
2. `href` wins and `onSelect` is ignored when `href` is set. A test covers it, and the JSDoc on `KanbanItem` says so.
3. A viewport media query (`max-width: 639.98px`), not a container query, because `foundation.css` has none and the issue says "under 640px".

## Hive result (scope `tonycodes/mortar`, main @ 016b94f, index `ready`, not stale)

- No `Kanban` (or any board, lane or column-of-cards component) exists in `src`, `previews`, `manifests` or `tests`. The issue is open with no comments and no PR, so it is not resolved or obsolete.
- Closest prior art: `GridList` (`src/display.tsx:363`). It is a labelled `ul`, each `li` is a card that follows the brand surface (`foundation.css` `:where(... .m-grid-list > li ...)`), the title is a link inside a heading, and `meta` and `actions` sit beside it. Its tests are `tests/lists.test.mjs`, `tests/data-ecommerce-variants.test.mjs` and `tests/browser/application.spec.mjs`.
- Keyboard prior art: `Tabs` (`src/primitives.tsx:765`) and its probe `tabs` in `tests/support/probes.mjs`.
- `importers_of src/display.tsx`: 7 files (application, chat, choice, docs, ecommerce, marketing-sections, workspace). This is one reason Kanban should go in its own file and not in `display.tsx`.
- Template for a new component: PrintRoot (#264, commit da4fc13). It added a manifest, a preview, an entry in `playground/taxonomy.json`, `src/index.ts` exports, a CHANGELOG entry, a unit test, a browser spec, a visual spec that skips until a baseline exists, and a factory in the component-marker test.
- Hive friction: `semantic_search_nodes` runs FTS only (`embeddings: not_configured`), so "Kanban board columns" matched any test whose name contains "column". `tests_for GridList` also returned TestimonialGrid and Testimonial as "indirect" tests, which they are not.

## Approach

Add a new file, `src/kanban.tsx`, with `Kanban` and the types `KanbanProps`, `KanbanColumn` and `KanbanItem`, using the API from #321 as written. It composes `Badge` (its tones and text) and `Button` (for the Show / Collapse toggle), plus the existing `headingTag`, `KitLink`, `componentRoot` and `cx` helpers. No new dependencies.

Markup (the unit tests fix this shape):

```html
<section
  data-m-component="Kanban"
  class="m-kanban"
  aria-label="Board"
  data-layout="scroll"
>
  <section class="m-kanban-column" aria-labelledby="{id}-h">
    <header>
      <h3 id="{id}-h">Ready to claim <span class="m-kanban-count">2</span></h3>
      <p>description</p>
      <button type="button" aria-expanded="true" aria-controls="{id}-list">
        Collapse<span class="sr-only"> Ready to claim</span>
      </button>
    </header>
    <ul id="{id}-list" class="m-kanban-list" [hidden when collapsed]>
      <li>
        <!-- the card: brand surface, like .m-grid-list > li -->
        <p class="m-kanban-eyebrow">GD-61 · GitDocs</p>
        <button type="button" class="m-kanban-title">
          Add search to GitDocs
        </button>
        <!-- or <a href>, or plain text -->
        <p>description</p>
        <Badge tone>…</Badge>…
        <div class="m-kanban-meta">…</div>
        <div class="m-kanban-actions">…</div>
      </li>
    </ul>
    <p>3 delivered</p>
    | <empty>Nothing here</empty>
  </section>
</section>
```

- Ids come from `useId`, so two boards on one page never share an id.
- Keyboard: a `keydown` handler on the board acts only when the event target is a `.m-kanban-title`. It moves focus between the focusable titles of expanded columns. Arrow keys call `preventDefault`, so the page does not scroll, and the target is scrolled into view inside the board.
- CSS: a `== Kanban ==` section in `src/foundation.css` (or the application family stylesheet the source maps to). `li` joins the card `:where()` list so the brand's `surface` applies. `scroll` is a flex row with `overflow-x: auto` and `min-inline-size` columns. `stack`, and `scroll` under 640px, is a single column. The focus ring is the kit's existing `:focus-visible` style. On an inverse surface the tokens remap through the existing `[data-tone]` cascade.

## Decisions for Ray (my recommendation first)

1. **"Tab reaches each item's title" versus "roving focus, like Tabs".** These conflict: in true roving focus only one title is in the tab order.
   - **(Recommended) A: every title stays in the tab order, and the arrow keys are an accelerator.** It matches the first sentence of the spec, actions stay reachable with Tab, and there is no hidden-focus surprise on a board that people scan. The red tests assume this ("Tab reaches every item's title…").
   - B: true roving tabindex. One title per board is tabbable and its actions follow it. Tab then reaches only the current item's actions.
2. **Arrow movement at the edges and across gaps.** Recommended: no wrap at either end. Left and Right skip empty and collapsed columns, and keep the item's position, clamped to the last item. Home and End go to the first and last item **in the column**, not on the board. The tests assume all of this.
3. **What the arrow keys do on an action, and on a plain-text title.** Recommended: they do nothing when focus is on an action (a nested control may need its own arrow keys). A title with no `onSelect` or `href` is not focusable, so it is skipped.
4. **The toggle's accessible name.** The visible text is "Show" or "Collapse", and the name is "Show Done" or "Collapse Done" (a visually hidden column title), so several toggles are told apart and the label is still in the name. The tests pin this.
5. **The count is part of the column heading,** so the column's name is, for example, "Ready to claim 2" (as Tabs does with counts). The alternative is to keep it outside the heading, so the name is only the title. The tests accept both in the unit test (they check for `.m-kanban-count`), but the browser test names the heading `/^Ready to claim\b.*2/`.
6. **The collapsed list stays in the DOM with `hidden`,** so `aria-controls` always points at a real element. The tests require this for a collapsible column.
7. **The card's hit area.** GridList stretches the title link over the whole card. For v1 I recommend **not** stretching it: the card holds badges and actions, and the spec says "kept out of the title's hit area". The tests do not require a stretched area. Ray can choose to match GridList instead.
8. **`href` and `onSelect` together.** Recommended: render a link and also call `onSelect` on click (useful for client-side routing). This is untested. Ray could choose "href wins" instead.
9. **The 640px fallback: a container query or the viewport?** Recommended: a container query, because the board often sits in a narrow panel. The tests check a 390px viewport, where either works.
10. **Item titles are not headings.** Each column already has a heading, and a heading per card would make a long heading outline. GridList does use headings. Ray may prefer `itemHeadingLevel` for consistency.
11. **Harness change:** `scripts/test-contract.mjs` registers `Kanban: "kanban"`, and `tests/support/probes.mjs` adds the `kanban` probe, as TESTING.md requires for a new interactive export. Under CONTRIBUTING.md this needs the maintainer's review.

## Files for the implementation (after approval)

- `src/kanban.tsx`: new. `src/index.ts`: export `Kanban` and the three types.
- `src/foundation.css`: the Kanban section, and `.m-kanban-list > li` in the card surface list.
- `manifests/mortar-kanban.json`: kit `application`; profile `composite`, probe `kanban`, target `.m-kanban`, states `["long", "inverse"]` if `previews/StateFixture.tsx` gets the matching cases (otherwise `[]`, because the spec covers them). `contract.dependencies` is `["Badge", "Button"]`.
- `previews/KanbanPreview.tsx`: the fixture described at the top of `tests/browser/kanban.spec.mjs`, with agent-board data as #321 asks.
- `playground/taxonomy.json`: Application › Lists and tables.
- `scripts/browser-selection.mjs`: `"src/kanban.tsx": ["tests/browser/kanban.spec.mjs"]`.
- `catalog.json` from `npm run catalog`, run after `npm run check` shows only Kanban drift. `CHANGELOG.md`: an entry under `## Unreleased`, Added. No version bump (the release computes it). `package.json` `repository` stays untouched.
- `tests/visual/baselines/linux/kanban-*.png` and `tests/visual/README.md`: Linux candidates from the visual-candidates workflow, for the maintainer to accept. Never from the Mac.

## Tests (all red now, each for the right reason)

**`tests/kanban.test.mjs`: 18 node tests,** server-rendered against `dist`. They fail because `UI.Kanban` is undefined ("Element type is invalid") or the types are missing from `dist/index.d.ts`:
labelled root section; layout default and `stack`, and className; columns are sections labelled by h3 headings; `headingLevel`; ids unique across two boards; count default and override (including 0); column description; one list per column with an `li` per item; title as button, link or plain text; title is the only control, with actions as siblings; eyebrow, description and meta; badges are `Badge`s with tone and text; default and custom empty content; no toggle without `onToggleCollapsed`; `aria-expanded` and `aria-controls` point at the list; collapsed hides the list and shows the summary while the count stays; collapsed with no toggle; the types are exported.

**`tests/component-marker.test.mjs`:** a `Kanban` factory. It is red until Kanban is in the catalogue.

**`tests/browser/kanban.spec.mjs`: 20 Playwright tests** against the built playground. All are red with "catalog entry for Kanban":
roles and names; title versus actions, with select and claim callbacks; Tab order; Up, Down, Home and End; Left and Right with skip and clamp; arrow keys on actions; collapse and expand with focus kept; empty column; long titles and six badges wrap; scroll layout at 1280 and 800 (one row, board scrolls, no page overflow, focus scrolls into view); phone stack at 390; `stack` layout; visible focus rings; cards match `.m-card` under bordered, raised and flat; axe in light and dark, collapsed and expanded; inverse surface contrast of at least 4.5 and axe in light and dark.

**`tests/support/probes.mjs`: the `kanban` probe,** run by `components.spec.mjs` once the manifest exists.

**`tests/visual/kanban.spec.mjs`: 8 screenshots** (board, phone, expanded, keyboard focus × light and dark). They skip until a Linux baseline is accepted, and still render in candidates mode for the PR's visual evidence.

Local runs, as briefed: `node --test tests/kanban.test.mjs tests/component-marker.test.mjs tests/test-contract.test.mjs` and `npx playwright test tests/browser/kanban.spec.mjs --project browser --workers=2`.

## What changed from the plan in implementation

- The Kanban CSS is in `src/data.css`, next to GridList (the Lists and tables family). `foundation.css` only gains `.m-kanban-list` in the list reset and `.m-kanban-list > li` in the card surface list.
- `.m-kanban` is `position: relative`. Without it, the toggle's visually hidden column name (absolutely positioned) escaped the board's scroller and widened the page by 217px at 800px. The browser test "scroll layout … scrolls the board, not the page" caught this.
- The manifest declares no `testing.states`. The browser spec covers empty, long, inverse and surface directly, because the shared `empty` state looks for "No records".
- An empty column's list is `hidden`, like a collapsed one, so it is not announced as an empty list. Its empty content sits after the list.
- `scripts/browser-selection.mjs` maps `src/kanban.tsx` and `src/data.css` to `tests/browser/kanban.spec.mjs`.
