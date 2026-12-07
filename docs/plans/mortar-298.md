# #298: inline code for emails

Status: tests and plan only, waiting for Ray's review. Parent: #294.

Nothing on `main` does this today. `EmailCode` is a large block for a one-time code, and Hive finds no `EmailInlineCode` in any indexed repository.

## Approach

Add `EmailInlineCode`, a `<code>` element with inline styles, for a slug, an ID or a command inside `EmailText`:

```tsx
<EmailText>
  Your address is <EmailInlineCode>{slug}</EmailInlineCode>.
</EmailText>
```

- **Props:** `children: ReactNode`, like the other text components. The type is `EmailInlineCodeProps`.
- **Colours:** #295's tokens only, with no hex values. The issue's names map as follows:

  | Issue          | Token              | Used for |
  | -------------- | ------------------ | -------- |
  | `theme.sunken` | `theme.background` | Fill     |
  | `theme.ink`    | `theme.text`       | Text     |

- **Font:** `theme.mono` at `0.875em`, so it follows both `EmailText` sizes. The tests do not fix the size.
- **Shape:** `2px 4px` padding and a 4px radius. Outlook for Windows ignores padding on inline text, so the fill is tighter there.
- **Wrapping:** `word-break: break-word`.
- **Muted text:** the code keeps the `text` colour inside `tone="muted"`.

### Why `word-break`

Measured in Chromium, with a 120-letter value in `EmailShell` on a 375px screen:

| Style                       | Email width |
| --------------------------- | ----------- |
| None                        | 1109px      |
| `overflow-wrap: break-word` | 1109px      |
| `overflow-wrap: anywhere`   | 375px       |
| `word-break: break-word`    | 375px       |
| `word-break: break-all`     | 375px       |

`break-all` can also split a short value that would fit on the next line. #297's plan proposes `word-break: break-word` for long titles too. This was not tested in real mail clients.

## Files

After review:

- `src/email-components.tsx`: the component and its props type.
- `src/email.ts`: both exports.
- `docs/email.md`: a row in the components table.
- `CHANGELOG.md`: an entry under `## Unreleased`.
- `tests/email-palette.test.mjs` (added by #295): include the component in its `components` email, so "every email paints only palette colours" covers it.

No template, theme or playground file changes.

## Tests

In `tests/email.test.mjs`. All 7 are red because `EmailInlineCode` does not exist.

1. `EmailInlineCode renders themed code inside a paragraph`: mono font, `background` fill, `text` colour, no class or CSS variable, in default and muted text. Each token has its own colour in the test, so using `sunken` or `ink` fails.
2. `inline code outside a shell uses the neutral theme`
3. `inline code reads as plain words in the text part`: the whole sentence stays on one line.
4. `inline code escapes markup`: `<b>`, `<script>`, `<img onerror>` and `<a href>` payloads.
5. `a line break in inline code cannot start a new line of text`: the `\r\nBcc:` payload. Mortar writes no headers, so subject and From safety stay with the sending app.
6. `long inline code can wrap`: the rule above, and the value is unchanged in both parts.
7. `inline code's props type is exported`

There are no Playwright tests, because this is email markup with no front-end change.

Before the implementation PR is ready, every existing template is also rendered on `main` and on the branch, and the HTML and text compared byte for byte.

## Dependencies

- **#295 (PR #304, open) must merge first.** It adds the `background` and `text` tokens, the test that bans hex colours and the 4.5:1 contrast test for `text` on `background`. Without it the component does not compile and test 2 stays red.
- #296 (PR #303) and #297 (PR #305) edit the same files. Expect small merge conflicts.
- #299 (Welcome) can use this component for its code snippet.

The branding, product name, Reply-To and feature flag rules do not apply here: this component has no copy and sends nothing.

## Decisions for Ray

1. **Wrap or stay on one line?** The designer's Welcome email (`WelcomeEmail.tsx`) sets `white-space: nowrap` on its code. The issue says long values wrap. I recommend wrapping, because a long restaurant address would otherwise widen the email on a phone. The tests assume wrapping.
2. **A border?** The designer's code also has a 1px border; the issue has only a fill. I recommend adding it with the `border` token. Callouts and the footer have the same `background` colour as the code, so without a border the fill does not show there. The tests accept either. If you approve it, I add one assertion.
3. **Right-to-left emails.** Punctuation in a command or path can appear in the wrong order inside Arabic or Hebrew text. I recommend `dir="ltr"` on the `<code>`, with one test. It is not in the issue, so the tests do not require it.

## Hive

Scope `tonycodes/mortar`, `main` indexed and current at `14c3ff3`.

- **Before planning:** medium risk for `src/email-components.tsx` and `src/email.ts`, with 4 other files affected. Only `src/email-templates.tsx` imports the components file directly. `EmailCode` is used only by `VerifyEmail`, and neither changes. The result is the same on #295's branch (`4a5494e`).
- **Before the PR** (tests, plan and the two source files to change): risk 0.65, 8 affected flows, 26 "test gaps". The gaps it names are existing components. The email tests import `dist`, which Hive does not link to `src`. This branch was not indexed, so this ran against `main`'s graph.
