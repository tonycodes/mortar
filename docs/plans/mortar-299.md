# #299: Welcome email template

Status: tests and plan only, waiting for Ray's review. No implementation yet. Parent: #294.

Nothing on `main` does this today. `Notification` is the nearest template, but its footer says the email came from notification settings.

## Approach

Add `Welcome` to `src/email-templates.tsx`, built only from the existing email components and the private `Action` and `Detail` helpers:

```tsx
<Welcome
  productName={productName}
  theme={theme}
  action={{ label: "Open your dashboard", href: signinUrl }}
  expiresIn="30 minutes"
  links={[{ label: "Ordering page", href: pageUrl }]}
>
  Your ordering page is ready.
</Welcome>
```

In order, the email shows:

1. **Title:** `title`, or `Welcome to {productName}`. `preview` defaults to the title.
2. **Message:** `children`. A string becomes a paragraph, as in `Notification`.
3. **Action:** the button, then its URL to paste.
4. **Expiry:** "This link expires in {expiresIn}." It comes straight after the action, so it doesn't seem to cover the links below.
5. **Links:** one line each, `{label}: {URL}`, in normal body text.
6. **Footer:** "You received this email because this address was used to sign up for {productName}. If that wasn't you, you can ignore it." This is `VerifyEmail`'s wording.

Colours come only from #295's tokens, through the components. Corners stay rounded by default, as in every template. An app passes `buttonShape` and `cardShape` for the square look.

### How the designer's proposal maps

| Proposal                             | Here                                                                                   |
| ------------------------------------ | -------------------------------------------------------------------------------------- |
| Black square button                  | `primary` and `onPrimary` tokens, with `buttonShape="square"`                          |
| Card with a 4px radius               | `cardShape="square"` (0), or the default 12px                                          |
| 28px title                           | `headingSize="lg"`, once #297 (PR #305) merges                                         |
| "Your ordering link is `…`" snippet  | An entry in `links`, also below the button. `EmailInlineCode` works inside the message |
| Bold account name, two paragraphs    | The app's own `EmailText` elements in `children`                                       |
| "Questions? Reply or contact …" line | The app's `footer`. It replaces the default, so it must also say why the email came    |
| 560px wide, 15px text                | The shared 600px and 16px                                                              |
| No URL under the button              | The URL is shown, as the issue asks                                                    |

## Files for the implementation

- `src/email-templates.tsx`: `Welcome` and `WelcomeProps`.
- `src/email.ts`: both exports.
- `playground/email-preview.tsx`: a `welcome` entry, labelled so its frame title is "Welcome email, HTML".
- `docs/email.md`: a row in the templates table.
- `CHANGELOG.md`: an entry under `## Unreleased`. No version bump.
- `tests/visual/baselines/linux/email-welcome-{375,600}.png` and `tests/visual/README.md`: images from the `visual-candidates.yml` workflow, never from a Mac.

No existing template, component or theme value changes.

## Tests

All of these are red because `Welcome` does not exist.

**`tests/email.test.mjs`, 8 new tests:**

1. `Welcome greets by product and lists its links`: runs with two product names, so neither can be hard-coded.
2. `Welcome needs only a product, a message and an action`
3. `Welcome takes its own title, preview and footer`
4. `Welcome's expiry follows the action, before the links that don't expire`
5. `Welcome keeps a message made of email components as it is`
6. `Welcome rejects relative and javascript: links`: for `action` and `links`.
7. `every value Welcome shows is text, never markup`: the `<script>`, `<img onerror>`, `<a href>` and `\r\nBcc:` payloads, in all eight places that show text.
8. `Welcome's props type is exported`

**`Welcome` joins the shared fixtures**, which turns five more tests red:

- `Welcome renders self-contained HTML and a complete plain-text part` (new from the fixture; checks that every HTML link is in the text)
- `a square card changes only the card's radius in Welcome` (new from the fixture)
- `buttonShape on the shell reaches a template's button` (existing)
- `buttons stay rounded by default` (existing)
- `every email paints only palette colours` in `tests/email-palette.test.mjs` (existing)

The existing three still cover the other templates and go green again with `Welcome`. #295's test that bans hex colours already reads `src/email-templates.tsx`.

**Playwright**, because the playground preview changes:

- `tests/browser/tool-pages.spec.mjs`: `the email preview shows the welcome email, its links and plain text`, at 390px with axe and overflow checks. CI already runs this file when the email source changes.
- `tests/visual/golden.spec.mjs`: `email welcome 375` and `email welcome 600`. Not run locally, because the baselines are Linux only.

## Dependencies

- #295 (PR #304), #296 (PR #303) and #298 (PR #312) are merged.
- #297 (PR #305) is open. Nothing here needs it, and `headingSize` will reach `Welcome` through `EmailTemplateProps`. Both edit `tests/email.test.mjs`, `docs/email.md` and `CHANGELOG.md`, so expect small conflicts.
- #300 (Billing) will add to the same files and test fixtures. Merge one at a time.
- ordernow.dev #928 uses this template.

## For Ray to decide

1. **A message with a name in it.** `<Welcome>Hi {name}.</Welcome>` gives React a list, not a string, so under the issue's rule it gets no paragraph: no text size, line height or space before the button. `Notification` does this today (checked by rendering it). A welcome message will often include a name.
   - **A (recommended):** `Welcome` also wraps a list made only of strings and numbers. This adds one test. `Notification` could get the same fix in its own issue, because that changes existing emails.
   - **B:** keep the issue's rule, and document that such a message needs an `EmailText` or a template string.

   The tests pass with either.

2. **Where `productName` lives.** The decisions file calls it a theme token, but #295 did not add it to `EmailTheme`, and every template takes it as a prop.
   - **A (recommended):** keep the prop. Ordernow exports `productName` next to its theme and passes it in. The tests assume this.
   - **B:** add it to `EmailTheme`. That changes every template, so it needs its own issue.

## Rules that don't apply here

- **Diner branding, provider footer and Reply-To:** a welcome email goes to the restaurant, so it carries the product's brand.
- **Subject and From headers:** Mortar writes none. Keeping line breaks out of them is the sending app's job (ordernow.dev #926 and #928).
- **Feature flag:** it belongs to ordernow.dev #927 and #928.

## Hive

Scope `tonycodes/mortar`, `main` indexed and current both times.

- **Before planning** (`bfbedb3`): low risk for `src/email-templates.tsx`, `src/email.ts` and `playground/email-preview.tsx`. Two other files are affected: `playground/main.tsx` and `tests/visual/golden.spec.mjs`. No Mortar `Welcome` template exists. The only `WelcomeEmail` in any indexed repository is an unrelated PHP class in `tonycodes/cloud.tony.codes`.
- **Before the PR** (`82aa7f3`), tests and plan: risk 0.50, no affected flows, one "test gap" (`visit`, a helper inside a test).
- **Before the PR**, the three source files to change: risk 0.80, 7 affected flows, 20 "test gaps". The gaps it names are existing templates and helpers. The email tests import `dist`, which Hive does not link to `src`. `Action` is used by four templates and does not change.

This branch was not indexed, so both ran against `main`'s graph.
