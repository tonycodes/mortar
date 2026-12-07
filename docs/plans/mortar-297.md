# #297 Email: bigger heading option

Status: tests and plan only, waiting for Ray's review. No production code is written yet.

## Approach

- `EmailHeading` takes `size?: "md" | "lg"`. It applies to level 1 only; level 2 stays at 18px on a 26px line.
- `EmailShell` takes `headingSize?: "md" | "lg"` and passes it down through `ShellContext`. `EmailTemplateProps` gets the same prop. Every template already spreads `...shell`, so no template body changes.
- A heading's own `size` wins over the shell's. With neither, the title is `md`, as today.
- `lg` changes the font size and line height, and lets a long word break (decision 2). Weight, margin, font and colour stay the same.
- The sizes live in `src/email-components.tsx`. No colour is added.

## Decisions for Ray

1. **The large size (UX).** Recommendation: **28px on a 34px line**, as in the designer's `WelcomeEmail.tsx`, which is the reference for #299. The issue suggests 32px on 40px, but says to confirm it here. On a phone, a long title (81 characters) takes 4 lines at 24px and at 28px, and 6 lines at 32px. The tests assume 28px; `LARGE_TITLE` in `tests/email.test.mjs` is the one place to change it.
2. **Long words.** Recommendation: add `word-break: break-word` to `lg` titles only. Diner emails put the restaurant's name in the title, and one long word makes the whole email wider than the phone. The tests assume this. Page width in Chromium with a 375px screen:

   | Longest word in the title | 24px (today) | 28px  | 32px  | 28px or 32px with `word-break` |
   | ------------------------- | ------------ | ----- | ----- | ------------------------------ |
   | 23 letters                | 375px        | 402px | 446px | 375px                          |
   | 32 letters                | 432px        | 489px | 545px | 375px                          |

   `overflow-wrap: break-word` made no difference, because the email is laid out in tables. Other mail apps were not tested. The default size already has this problem with very long words. Fixing it there would change existing emails, so it needs its own issue.

3. **Weight and spacing.** The designer's title is also bolder (700, not 600) and has 24px below it, not 16px. Recommendation: leave both out, because the issue is about size only. If #299 needs them, add them to `lg` here, so every large title matches.

## Files for the implementation

- `src/email-components.tsx`: `size`, `headingSize` and the context value.
- `src/email-templates.tsx`: `headingSize` on `EmailTemplateProps`.
- `docs/email.md`: `EmailHeading`, `EmailShell` and the props every template takes.
- `CHANGELOG.md`: a line under `## Unreleased`. No version bump; the release is #301.

`src/email.ts` and `src/email-theme.ts` do not change.

## Tests

All in `tests/email.test.mjs`, which runs against `dist`.

Red on purpose (11):

- `a large heading uses the bigger size`: the title's whole style, and the same plain text as the default.
- `headingSize changes only the title in …`: one test for each of the six templates. Exactly one `h1`, the rest of the HTML identical, and the text identical.
- `headingSize reaches a template's title and leaves level 2 alone`: also covers `size="lg"` on a level 2 heading.
- `a heading's own size wins over the shell's`
- `a large title takes its colour from the heading token`: **stays red until #295 is on `main`.**
- `the heading size is typed on the heading, the shell and every template`: reads the built `.d.ts` files, because the other tests are plain JavaScript.

Green today, as guards (2):

- `headings keep 24px by default`: also checks that `headingSize="md"` gives the same output as leaving it out.
- `a large title is text, never markup`: the HTML payloads from ordernow.dev #936.

"Byte-for-byte the same" is checked once during implementation, by rendering all six templates before and after and comparing. A stored copy would break on every React Email update. The 375px check is repeated then too.

No Playwright tests: this is email markup, with no front-end change.

## Dependencies and overlap

- **#295 (#304, draft)** adds the `heading` token, moves `EmailHeading` onto it and adds the no-hex test. It should merge first. This issue uses the token and does not add it.
- **#295 and #296 (#303, draft)** also edit `EmailShellProps` and `EmailTemplateProps`, and #295 edits `ShellContext`. #304 also adds its tests at the end of `tests/email.test.mjs`. Expect small merge conflicts. Merge `main` into this branch; no force push.
- **#299 and #300** can use `headingSize` once this lands, and should add their templates to `TITLED` in the tests.

## Stage 2 rules that don't apply here

Product name, From name, Reply-To, the provider footer, subject lines and feature flags belong to the ordernow.dev issues. Mortar renders emails and does not send them, so the `\r\nBcc:` header payload is tested there.

## Hive

Scope `tonycodes/mortar`, ready and current at `14c3ff3`, the commit this branch starts from.

- **Before planning:** changing `src/email-components.tsx` and `src/email-templates.tsx` is low risk. Outside those files it reaches only `playground/email-preview.tsx` and `playground/main.tsx`. `EmailHeading` is called by all six templates. No other indexed repository defines an `EmailHeading`.
- **Before the pull request**, over the tests, this plan and the two source files to change: risk 0.80, 8 affected flows and 41 "test gaps". The email tests import `dist`, which Hive does not link to `src`, so it counts covered code as untested. The branch was not indexed, so this ran against `main`'s graph.
