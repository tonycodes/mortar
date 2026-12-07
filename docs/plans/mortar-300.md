# #300: Billing email template

Status: tests and plan only, waiting for Ray's review. No implementation yet. Parent: #294.

Nothing on `main` does this today. `Receipt` is the nearest template, but it is for an order that is already paid.

## Approach

Add `Billing` to `src/email-templates.tsx`, built only from the existing email components and the private `Action` and `Detail` helpers:

```tsx
<Billing
  productName={productName}
  theme={theme}
  invoiceNumber="INV-1042"
  period="November 2026"
  lines={[{ label: "Orders in period", value: "214" }]}
  total={{ label: "Amount due", value: "£53.18" }}
  dueDate="8 December 2026"
  action={{ label: "Pay now", href: payUrl }}
>
  Please settle this within 7 days.
</Billing>
```

`period`, `items`, `lines`, `title` and `children` are optional. Amounts and dates are preformatted strings. In order, the email shows:

1. **Inbox preview:** "Invoice INV-1042: £53.18 due by 8 December 2026".
2. **Title:** `title`, or "Your {productName} invoice".
3. **Invoice line:** "Invoice INV-1042, November 2026", or just the number without a period.
4. **Summary:** `items`, `lines` and `total`, in `EmailSummary`.
5. **Due date:** "Payment due by 8 December 2026", in a callout, with the note (`children`) after it.
6. **Action:** the button, then its URL to paste.
7. **Footer:** "You received invoice INV-1042 because this address gets billing emails from {productName}."

### The blue payment-due box

It becomes a neutral `EmailCallout`, which uses only existing tokens: `background` for the fill, `border` for the edge and `text` for the words. A #295 test already holds `text` on `background` to 4.5:1. **No new token is needed.** The `info` tone would keep a blue edge, but that colour is outside the 11 palette tokens and an app's palette can't change it.

### How Ordernow's invoice maps (ordernow.dev #930)

| Today                                   | Here                                                          |
| --------------------------------------- | ------------------------------------------------------------- |
| "Platform invoice for {restaurant}"     | `title`                                                       |
| Invoice number and period               | `invoiceNumber`, `period`                                     |
| "Orders in period"                      | An entry in `lines`                                           |
| "Amount due"                            | `total`                                                       |
| Blue box with the due date and the note | `dueDate` and `children`                                      |
| Orange "Pay now" button                 | `action`, in the `primary` and `onPrimary` tokens             |
| "Order Now — Platform billing"          | The default footer, or the app's own `footer`                 |
| "Just reply to this email" (text only)  | Part of `children` or `footer`, so it is in the HTML part too |

## Files for the implementation

- `src/email-templates.tsx`: `Billing` and `BillingProps`.
- `src/email.ts`: both exports.
- `playground/email-preview.tsx`: a `billing` entry labelled "Billing".
- `docs/email.md`: a row in the templates table.
- `CHANGELOG.md`: an entry under `## Unreleased`. No version bump.
- `tests/visual/baselines/linux/email-billing-{375,600}.png` and `tests/visual/README.md`: images from the `visual-candidates.yml` workflow, never from a Mac.

No existing template, component or theme value changes.

## Tests

All of these are red because `Billing` does not exist.

**`tests/email.test.mjs`, 9 new tests:**

1. `Billing states the invoice, period, amount and due date`: in the HTML and the text, with two product names so neither can be hard-coded.
2. `Billing works without a period, items or lines`
3. `Billing never says the invoice is paid`: no "paid", "receipt" or "thank".
4. `Billing's due date is a neutral callout in palette colours`
5. `Billing's note comes after the due date, before the action`
6. `Billing takes its own title and footer`
7. `Billing rejects a relative or javascript: action link`
8. `every value Billing shows is text, never markup`: the `<script>`, `<img onerror>`, `<a href>` and `\r\nBcc:` payloads, in all 15 places that show text.
9. `Billing's props type is exported`

**`Billing` joins the shared fixtures**, which turns five more tests red:

- `Billing renders self-contained HTML and a complete plain-text part` (new from the fixture; checks that every HTML link is in the text)
- `a square card changes only the card's radius in Billing` (new from the fixture)
- `buttonShape on the shell reaches a template's button` (existing)
- `buttons stay rounded by default` (existing)
- `every email paints only palette colours` in `tests/email-palette.test.mjs` (existing)

#295's test that bans hex colours already reads `src/email-templates.tsx`.

**Playwright**, because the playground preview changes:

- `tests/browser/tool-pages.spec.mjs`: `the email preview shows the billing email, its due date and plain text`, at 390px with axe and overflow checks.
- `tests/visual/golden.spec.mjs`: `email billing 375` and `email billing 600`. Not run locally, because the baselines are Linux only.

## Dependencies

- #295 (PR #304), #296 (PR #303) and #298 (PR #312) are merged. `productName` stays a template prop, as decided in #295's plan.
- #297 (PR #305) is open. Nothing here needs it, and `headingSize` will reach `Billing` through `EmailTemplateProps`.
- #299 (Welcome, draft PR #316) adds to the same files. The tests here sit in different places to limit conflicts. Merge one at a time.
- ordernow.dev #930 uses this template.

## For Ray to decide

1. **Where the note goes.** The issue says "a note under the summary".
   - **A (recommended):** inside the callout, under the due date, as in today's invoice. A note with a value in it (`Pay within {days} days`) is then styled correctly, so #316's open question about such messages doesn't arise here.
   - **B:** its own paragraph below the callout. This needs the answer to #316's question.

   The tests pass with either.

2. **The neutral callout (for UX to confirm).** It is quieter than the blue box: a grey fill and a grey edge, with the due date in bold.
   - **A (recommended):** keep it neutral.
   - **B:** an edge in the `accent` token. That needs a new `EmailCallout` option, so its own issue, and a change to the callout test here.

## Rules that don't apply here

- **Diner branding, provider footer and Reply-To:** the invoice goes to the restaurant (`sendInvoiceEmail` in ordernow.dev), so it carries the product's brand.
- **Subject and From headers:** Mortar writes none. Keeping line breaks out of them is the sending app's job (ordernow.dev #926 and #930).
- **Feature flag:** it belongs to ordernow.dev #927 and #930.

## Hive

Scope `tonycodes/mortar`, `main` indexed and current at `82aa7f3` both times. This branch was not indexed, so both ran against `main`'s graph.

- **Before planning:** low risk for `src/email-templates.tsx` and `src/email.ts`. Three other files are affected: `playground/email-preview.tsx`, `playground/main.tsx` and `tests/visual/golden.spec.mjs`. No `BillingEmail` exists. `EmailCallout` is called only by `Invite`, and neither changes.
- **Before the PR**, tests and plan: risk 0.50, no affected flows, one "test gap" (`visit`, a helper inside a test).
- **Before the PR**, the three source files to change: risk 0.80, 7 affected flows, 20 "test gaps". The gaps it names are existing templates and helpers. The email tests import `dist`, which Hive does not link to `src`.
