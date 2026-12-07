# #296 Email: square card variant

Status: tests and plan only. No implementation until Ray has reviewed this.

## Approach

Add `cardShape?: "rounded" | "square"` to `EmailShell`, default `"rounded"`. `"square"` sets the message card's `borderRadius` to `0` and changes nothing else. `EmailCode` and `EmailCallout` keep their own shape.

Add the same prop to `EmailTemplateProps`. Every template already spreads `...shell` into `EmailShell`, so no template body changes. The prop does not go in `ShellContext`, because only the shell draws the card.

## Files for the implementation

- `src/email-components.tsx`: the prop and the card's radius.
- `src/email-templates.tsx`: the prop on `EmailTemplateProps`.
- `docs/email.md`: `EmailShell` and the props every template takes.
- `CHANGELOG.md`: a line under `## Unreleased`. No version bump; the release is #301.

`src/email.ts` and `src/email-theme.ts` do not change.

## Tests

All in `tests/email.test.mjs`, which runs against `dist`.

Red on purpose (10):

- `a square card has no corner radius`: the HTML, and the same plain text as the rounded card.
- `cardShape reaches a template's card`: `Notification`, HTML and text.
- `a square card changes only the card's radius in …`: one test for each of the six templates. The square HTML must equal the rounded HTML except for the card's radius, and the text must be identical.
- `a square card takes its border and fill from the theme`: the `border` and `surface` tokens, with distinct values.
- `cardShape is typed on the shell and on every template`: reads the built `.d.ts` files. The other tests are plain JavaScript, so they would pass without the types.

Green today, as a guard (1): `cards stay rounded by default`. It also checks that `cardShape="rounded"` gives the same output as leaving it out.

The "byte-for-byte the same" criterion is checked once during implementation, by rendering all six templates before and after and comparing. A stored snapshot would break when #295 changes the palette.

No Playwright tests: this is email markup, with no front-end change.

## Dependencies

- **#295 (palette tokens)** has not landed and had no branch or pull request when this was written. The theme on `main` has `surface`, but calls the border colour `line`. The theme test uses #295's name, `border`, so it stays red until #295 lands.
- **The no-hex test** belongs to #295. This change adds no colour.
- **#295 and #297 to #300** edit the same files. Expect small rebases.

## Stage 2 rules that don't apply here

Product name, diner branding, Reply-To and feature flags belong to the Ordernow issues. `cardShape` is set by the developer and prints no customer text, so it adds no escaping risk.

## For Ray to decide

1. **Merge order.** I recommend #295 first, then this. The issue says this has no dependencies, but the `border` token makes it depend on #295. To merge this first, the theme test would have to use `line`, and #295 would then change it.
2. **The square look.** I took "square" as a radius of exactly 0, with the same 1px border, fill and 32px padding. There is no StarSling reference to check against. Outlook for Windows ignores `border-radius`, so its cards are already square.

## Hive

Scope `tonycodes/mortar`, indexed and current at `14c3ff3`, the commit this branch starts from.

- **Before planning:** changing `src/email-components.tsx` and `src/email-templates.tsx` is low risk. Outside those files it reaches only `playground/email-preview.tsx` and `playground/main.tsx`. Hive lists `src/email-templates.tsx` as the only importer of the components (it does not list the `src/email.ts` re-export). No other indexed repository defines an `EmailShell`.
- **Before the pull request**, on the changed files: 0 affected flows, 0 test gaps, risk score 0.50. The branch itself was not indexed, so this ran against `main`'s graph.
