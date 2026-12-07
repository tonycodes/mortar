# #295: square email buttons and the named colour palette

Status: tests and plan only, waiting for Ray's review. No production code is written yet.

## What changes

1. **Square buttons.** `EmailButton` takes `shape` (`"rounded"`, the default, or `"square"`). `EmailShell` and every template take `buttonShape`. A button's own `shape` wins.
2. **Named palette.** `emailTheme(brand?, palette?)` gets a second argument holding any of the 11 tokens: `primary`, `primaryHover`, `onPrimary`, `link`, `heading`, `text`, `mutedText`, `border`, `background`, `surface` and `accent`. `EmailTheme` gets the six names it lacks: `primaryHover`, `heading`, `text`, `mutedText`, `border` and `background`.
3. **Hex check.** A test fails if any `src/email*.ts(x)` file except `email-theme.ts` has a hex colour in its code. New files are covered automatically.

Emails that use neither option stay byte-for-byte the same.

## Decisions for Ray

1. **Footer contrast (UX).** `mutedText` `#71717a` on `background` `#f4f4f5` is 4.40:1, below the 4.5:1 minimum. That pair is the footer of every email, including the provider line in diner emails. It passes on the white card (4.83:1). Recommendation: darken `mutedText` slightly, for example to `#6b6b74` (4.80:1 on the background). The alternative is to use `text` for the footer. The contrast test leaves this pair out until it is decided.
2. **How an app passes its palette.** Recommendation: the second argument above, because it uses the agreed names as they are. The alternative is to map them onto the existing brand names (`ink`, `muted`, `line`, `sunken`) and add `heading` to the brand type, which also changes the app theme. The tests assume the second argument.
3. **Where Order Now's values live.** Recommendation: in ordernow.dev, in one theme file added by the first of #928 to #934 to land. Mortar is a public kit, so here the values are only test data.
4. **`productName` as a theme token.** No Mortar issue owns this. Recommendation: no Mortar change. Templates already take a `productName` prop, so ordernow.dev keeps the name in that same theme file and passes it in. If it should be a field on `EmailTheme`, decide before #299 and #300 are implemented.
5. **Colours outside the 11 tokens.**
   - Cost lines in `EmailSummary` (`secondary`) use `text` when a palette sets it.
   - Code and callout fills (`sunken`) use `background`.
   - Callout edges for `info`, `success`, `warning` and `danger` keep Mortar's status colours, which are theme tokens but not in the list. Recommendation: accept this. It also gives #929 and #930 a possible answer for their highlight boxes.

## Files to change after approval

| File                                              | Change                                                                 |
| ------------------------------------------------- | ---------------------------------------------------------------------- |
| `src/email-theme.ts`                              | `EmailPalette` type, second argument, new tokens                       |
| `src/email-components.tsx`                        | `shape`, `buttonShape` through `ShellContext`; use the new token names |
| `src/email-templates.tsx`                         | `buttonShape` on `EmailTemplateProps`                                  |
| `src/email.ts`                                    | Export the new types                                                   |
| `playground/email-preview.tsx`                    | Hover and pressed colour, added to the preview frame only              |
| `docs/email.md`, `CHANGELOG.md` (`## Unreleased`) | Describe both                                                          |

How the tokens resolve:

- **Order:** the palette, then the brand, then today's default. `heading` falls back to `text`. Palette colours get the same checks as brand colours.
- **Older names** (`ink`, `secondary`, `muted`, `line`, `sunken`) stay and follow the palette, so #298, which is written against `theme.ink` and `theme.sunken`, works either way.
- **`primaryHover`** falls back to the brand's value, then to the same mix as `tokens.css`.
- **Hover:** sent emails have no `<style>`, so mail clients never see it. The preview finds buttons by React Email's `mso-padding-alt` style, so the sent HTML needs no marker.
- **`accent`:** no email component uses it today, and this issue adds no use.

One compatibility point: components will read the new names, so code that spreads a theme and overrides `ink` by hand would lose that override. A GitHub code search of both owners found no use of `@tonycodes-ui/mortar/email` outside Mortar.

## Tests

Red now, 12:

- `tests/email.test.mjs` (3)
  - a square button has no corner radius
  - buttonShape on the shell reaches a template's button
  - a button's own shape wins over the shell's
- `tests/email-palette.test.mjs` (8)
  - an app's palette sets every named email token
  - without a palette, the named tokens keep today's colours
  - primaryHover comes from the brand, or derives as in tokens.css
  - the older token names follow the palette
  - palette colours must be literal and opaque, like a brand's
  - every email paints only palette colours
  - each part of an email uses its own token
  - the approved palette is readable where emails use it
- `tests/browser/tool-pages.spec.mjs` (1, Playwright)
  - the email preview shows a button's hover and pressed colour

Green now, as guards, 4:

- buttons stay rounded by default
- a square button's label is text, never markup (the #936 HTML payloads)
- no email component or template contains a hex colour. The current code already has none. Putting `"#ffffff"` into `EmailButton` made it fail.
- the hex check finds a colour wherever one can be written

Byte-for-byte output is checked once during implementation, by rendering every template on `main` and on the branch and comparing. A stored copy would break on every React Email update. The existing visual baselines also cover it.

Not in this issue: the diner branding, From, Reply-To and subject tests. Mortar renders emails and does not send them, so those belong to ordernow.dev #928 to #934 and #938. So does the per-email flag.

## Dependencies and overlap

- Depends on nothing. #296 to #300 rely on these token names.
- #296 and #297 also edit `EmailShellProps`, `ShellContext` and `EmailTemplateProps`. Merge one at a time, this one first.
- #296 uses the same `"rounded" | "square"` values, so one shared type can serve both.
- #299 and #300 should add their templates to `emails()` in `tests/email-palette.test.mjs`.
- Every merge to `main` publishes a release.

## Hive

Scope `tonycodes/mortar`, ready and current at `14c3ff3`, the base of this branch.

- Changing the three email source files: low risk. 48 nodes change directly, and 2 other files are affected (`playground/email-preview.tsx` and `playground/main.tsx`).
- `email-theme.ts` is imported by `email-components.tsx` and `email-templates.tsx`. `EmailButton` is called by `Action`, `Receipt` and `Notification`.
- Across all indexed repos, `emailTheme` and `EmailTheme` are defined only in Mortar.
- Second run, before the PR, over the tests plus the files to change: risk 0.80, 8 affected flows and 49 "test gaps" (`EmailTheme`, `emailTheme`, `Cell` and others). The email tests import `dist`, which Hive does not link to `src`, so it counts code that `tests/email.test.mjs` covers as untested.

## Noticed, not changed

- `emailTheme(brand)` ignores a brand's `ink`, `secondary`, `muted` and `line`, although `docs/email.md` says it resolves a brand as `tokens.css` does. Fixing that would change existing emails, so it needs its own issue.
- `npm audit` reports one critical advisory, in the development install's `cross-spawn` (Windows command injection).
