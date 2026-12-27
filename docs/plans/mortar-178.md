# #178: Toaster dismisses toasts on its own, pauses on hover and focus, and shows five at most

Status: plan approved by Ray on 16 Dec 2026, and implemented.

## Ray's decisions

1. An error toast (`tone="danger"`) with no `duration` stays until dismissed, so Ordernow and GitDocs keep their errors. A `duration` set on an error is honoured, and `Infinity` means it stays.
2. The five newest toasts show and older ones are held back. Going over the cap does not call `onDismiss`.
3. A held-back toast keeps counting down. If it times out while held back, `onDismiss` is called then, so it does not come back later.
4. Only hover and keyboard-visible focus (`:focus-visible`) pause, not focus left by a mouse click.
5. An optional `duration` on each toast is enough. There is no Toaster-wide default.
6. Released as `feat!`, with a note under Breaking in the changelog.

## Hive result

Scope `tonycodes/mortar`, `ready`, main indexed at 6851e31, not stale. This branch starts from the same commit.

- `Toaster` is `src/feedback.tsx:158-280`. It has no timer for live toasts and no cap. The issue is open, has no comments, and no PR addresses it, so it is not already resolved.
- `callers_of`: `previews/ExtendedFixture.tsx`, `previews/PrintRootPreview.tsx` and `ToasterCase` in `tests/browser/fixtures/controls/main.tsx`.
- `tests_for`: one direct test, in `tests/controls-api.test.mjs`. An estate search also found the two browser tests in `controls.spec.mjs`.
- `get_impact_radius` for `src/feedback.tsx`: high risk, 70 nodes in 65 files within two hops. The file also holds ConfirmDialog and other components, so the change stays inside `ToastItem`, `Toast` and `Toaster`.
- Prior art: `tonycodes/yoji`, `src/shared/toasts.ts`. It keeps the time left across a pause, pauses the whole stack, and re-checks hover and focus when the list changes.
- Gaps in Hive, filled with grep and the GitHub API:
  - `importers_of src/feedback.tsx` returned 0, with a caveat about unresolved specifiers. Only `src/index.ts` imports it.
  - `traverse_code_estate` downstream returned no consumers, although Ordernow, GitDocs and BotBoard all depend on the package.
  - `tests_for` missed the browser tests and listed two unrelated Testimonial components.

## Current behaviour

`Toaster` is controlled: the app owns `items` and removes a toast when `onDismiss(id)` is called. Only the dismiss button calls it. Every item is drawn, so eight clicks on "Show toast" in the playground give nine toasts that never leave. The one timer in the component is the fallback that finishes an exit animation.

## Approach

**API.** `ToastItem` gets `duration?: number`: milliseconds before the toast dismisses itself, default 5000, or no limit for a danger toast. `Infinity` keeps any toast until it is dismissed. `Toast` on its own has no timer, so its props omit `duration`.

**Timers**, inside `Toaster`:

- One countdown per toast id, not per item object, because GitDocs builds new item objects on every render. A re-render leaves the countdown alone. A changed `duration` restarts it, for a toast that goes from "Uploading" to "Uploaded".
- On timeout, call the latest `onDismiss(id)` once. The app still removes the toast, and it eases out through the existing exit path.
- Removing a toast from `items` cancels its countdown, so `onDismiss` is never called for an id the app has already removed.
- `Infinity`, and anything above the browser's limit of 2,147,483,647 ms, sets no timer. `setTimeout` would otherwise fire at once.
- Toasts present on mount count down too. Unmounting clears every timer.

**Pause.** The pointer over the stack, or keyboard-visible focus in one of its toasts, pauses every toast, because one leaving would move the others under the pointer. Each resumes with the time it had left. Focus on the region itself does not pause: the region takes focus after the last toast is dismissed, and would hold later toasts forever. Hover and focus are re-checked when the list changes, because the browser sends no blur for a removed element.

**Cap.** A fixed five, drawn from the newest items. Held-back toasts keep counting down. The toast that holds focus is always one of the five, so the cap never drops focus to the page body (a DESIGN.md rule). Announcements still read the full `items`, so a held-back toast is announced once when it arrives and not again when it shows. While a toast eases out, a sixth, inert one can be on screen briefly.

## Existing consumers

| App      | Mortar  | Today                                         | After upgrading                                                                                                                                                         |
| -------- | ------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ordernow | 0.72.0  | Own 5-second timer for successes; errors stay | Successes work as now. Errors stay, as now. Hover will not hold a success until the app drops its own timer.                                                            |
| GitDocs  | 0.72.0  | Own timers, 4 seconds by default              | Default toasts work as now, since its timer fires first. Its `Infinity` error stays, because it is an error. A longer duration on any other tone would need passing on. |
| BotBoard | ^0.73.0 | No timers, so toasts pile up                  | Fixed with no edit. Errors stay until dismissed, as now, and the cap limits them.                                                                                       |

- An app timer that fires first removes the toast and cancels Mortar's. If both fire together, `onDismiss` only filters the list again, which is harmless in all three apps.
- The cancel matters most in GitDocs: its `onDismiss` looks the id up and calls `toast.dismiss(undefined)` if it is missing, which clears every toast.
- No app receives this without a version bump. Two pin exact versions, and `^0.73.0` does not accept 0.75.0. Those bumps are outside this issue.

## Files

- `src/feedback.tsx`: the `duration` type, timers, pause and cap, and the Toaster comment that says the consumer owns timeouts.
- `previews/ExtendedFixture.tsx`, `previews/PrintRootPreview.tsx`: `duration: Infinity` on the toast each starts with. Print, accessibility and motion tests rely on it staying.
- `manifests/mortar-toaster.json`: describe `duration`, the pause and the cap. Then review the drift and run `npm run catalog`.
- `CHANGELOG.md`: an entry under Unreleased, with how to keep a toast open.
- No CSS change is expected.

## Tests

Each was run before the implementation and failed because the behaviour was missing.

The browser tests run in CI: `scripts/browser-selection.mjs` already maps `src/feedback.tsx` to both spec files. They pause the page's clock, so they do not wait in real time.

| Test                                                                          | Failed before because               |
| ----------------------------------------------------------------------------- | ----------------------------------- |
| `controls.spec`: a toast dismisses itself after 5 seconds                     | Toast still there                   |
| A toast's `duration` overrides the default, and `Infinity` keeps it           | `onDismiss` never called            |
| Hovering pauses the stack, which resumes with the time left                   | Toasts never leave after the hover  |
| Keyboard focus pauses until focus leaves                                      | Toast never leaves after focus does |
| Focus left by a mouse click does not pause the stack (decision 4)             | Toasts still there                  |
| A danger toast stays until dismissed, unless it has a duration (decision 1)   | The timed error never left          |
| A toast held back by the cap keeps counting down (decision 3)                 | Six shown                           |
| A focused toast removed by the app does not leave the rest paused             | Second toast never leaves           |
| A re-render keeps the countdown, and a new `duration` restarts it             | Toast still there                   |
| A timeout calls `onDismiss` once, even if the app keeps the toast             | `onDismiss` never called            |
| A toast the app removes with its own timer is never reported again            | The other toast never leaves        |
| The stack shows the five newest and keeps the rest queued (decision 2)        | Eight shown                         |
| The cap never removes the toast that holds focus (decision 2)                 | Eight shown                         |
| The playground's Show toast button does not fill the page (the issue's steps) | Nine shown                          |
| `motion.spec`: a toast that times out eases out                               | Toast still there                   |
| `controls-api.test`: `ToastItem` takes a `duration`, and `Toast` does not     | Type has no `duration`              |
