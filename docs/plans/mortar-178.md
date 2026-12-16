# #178: Toaster dismisses toasts on its own, pauses on hover and focus, and shows five at most

Status: plan and failing tests only, waiting for Ray's review. Nothing is implemented.

## Questions for Ray

1. **Should error toasts (`tone="danger"`) time out too?** The request does not exempt them, and the red tests time them out. The reason to ask is that two apps hold errors on purpose, and both would lose them after 5 seconds when they upgrade:
   - Ordernow keeps every error until it is dismissed ("An error needs attention and stays until dismissed"), and `mortar-notifications.contract.test.tsx` checks it.
   - GitDocs raises its "Someone else changed this page. Copy your edits" error with `duration: Infinity`. Its Mortar adapter does not pass the duration on.

   Options: (a) errors time out like the rest, and those apps pass `duration: Infinity` when they upgrade; (b) an error with no `duration` stays until dismissed. I recommend (b): it keeps both apps working with no edit, the cap still limits the stack, and an app can still set a `duration` on an error. It changes one test, the `danger` case of "dismisses itself after 5 seconds".

2. **What happens to toasts over the cap of five?** I recommend showing the five newest and holding older ones back without calling `onDismiss`. A held toast shows again if there is room. The alternatives are to dismiss the oldest, which can lose an error nobody read, or to make new toasts wait, which delays feedback on what the person just did.

3. **Does a held-back toast keep counting down?** I recommend yes, so a burst of "Saved" messages does not come back seconds later. The cost is that in a burst of more than five, the oldest can expire without being seen, though they are still announced. No red test depends on this; I will add one for the answer.

4. **Should focus left behind by a mouse click pause the stack?** Dismissing a toast already moves focus to the next toast. If any focus pauses, then dismissing one toast with the mouse holds the others until the person clicks elsewhere. I recommend pausing only for focus the browser shows a ring for (`:focus-visible`), which covers keyboard use; the pointer already pauses by hovering. The request says "on focus, including keyboard focus", so this narrows it. No red test depends on it; I will add one for the answer.

5. **Is `duration` on each toast enough, or should `Toaster` also take a default for all its toasts?** I recommend per toast only, as scoped. A Toaster-wide prop can be added later without breaking anything.

6. **Is this `feat` or `feat!`?** Either releases as the next minor (0.75.0). I recommend `feat!` with a note under "Breaking" in the changelog, because toasts that stayed will now leave.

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

**API.** `ToastItem` gets `duration?: number`: milliseconds before the toast dismisses itself, default 5000, with `Infinity` to keep it until dismissed. `Toast` on its own has no timer, so its props omit `duration`.

**Timers**, inside `Toaster`:

- One countdown per toast id, not per item object, because GitDocs builds new item objects on every render. A re-render leaves the countdown alone. A changed `duration` restarts it, for a toast that goes from "Uploading" to "Uploaded".
- On timeout, call the latest `onDismiss(id)` once. The app still removes the toast, and it eases out through the existing exit path.
- Removing a toast from `items` cancels its countdown, so `onDismiss` is never called for an id the app has already removed.
- `Infinity`, and anything above the browser's limit of 2,147,483,647 ms, sets no timer. `setTimeout` would otherwise fire at once.
- Toasts present on mount count down too. Unmounting clears every timer.

**Pause.** The pointer over the stack, or focus in one of its toasts, pauses every toast, because one leaving would move the others under the pointer. Each resumes with the time it had left. Focus on the region itself does not pause: the region takes focus after the last toast is dismissed, and would hold later toasts forever. Hover and focus are re-checked when the list changes, because the browser sends no blur for a removed element.

**Cap.** A fixed five, drawn from the newest items. The toast that holds focus is always one of them, so the cap never drops focus to the page body (a DESIGN.md rule). Announcements still read the full `items`, so a held-back toast is announced once when it arrives and not again when it shows. While a toast eases out, a sixth, inert one can be on screen briefly.

## Existing consumers

| App      | Mortar  | Today                                         | After upgrading                                                                                                                                               |
| -------- | ------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ordernow | 0.72.0  | Own 5-second timer for successes; errors stay | Successes work as now. Errors depend on question 1. Hover will not hold a success until the app drops its own timer.                                          |
| GitDocs  | 0.72.0  | Own timers, 4 seconds by default              | Default toasts work as now, since its timer fires first. Its `Infinity` error depends on question 1. Any other duration over 5 seconds would need passing on. |
| BotBoard | ^0.73.0 | No timers, so toasts pile up                  | Fixed with no edit, apart from errors under question 1(b).                                                                                                    |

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

All 14 were run and fail because the behaviour is missing. Setup, fixtures and selectors work. They have not been proven to pass, because there is no implementation yet.

The browser tests run in CI: `scripts/browser-selection.mjs` already maps `src/feedback.tsx` to both spec files. They pause the page's clock, so they do not wait in real time.

| Test                                                                                               | Fails now because                   |
| -------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `controls.spec`: a neutral toast, and a danger toast, dismiss themselves after 5 seconds (2 tests) | Toast still there                   |
| A toast's `duration` overrides the default, and `Infinity` keeps it                                | `onDismiss` never called            |
| Hovering pauses the stack, which resumes with the time left                                        | Toasts never leave after the hover  |
| Keyboard focus pauses until focus leaves                                                           | Toast never leaves after focus does |
| A focused toast removed by the app does not leave the rest paused                                  | Second toast never leaves           |
| A re-render keeps the countdown, and a new `duration` restarts it                                  | Toast still there                   |
| A timeout calls `onDismiss` once, even if the app keeps the toast                                  | `onDismiss` never called            |
| A toast the app removes with its own timer is never reported again                                 | The other toast never leaves        |
| The stack shows the five newest and keeps the rest queued (question 2)                             | Eight shown                         |
| The cap never removes the toast that holds focus (question 2)                                      | Eight shown                         |
| The playground's Show toast button does not fill the page (the issue's steps)                      | Nine shown                          |
| `motion.spec`: a toast that times out eases out                                                    | Toast still there                   |
| `controls-api.test`: `ToastItem` takes a `duration`, and `Toast` does not                          | Type has no `duration`              |

After the implementation: `npm run check`, then the full browser and visual suites with two workers.
