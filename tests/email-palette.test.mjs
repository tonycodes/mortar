// #295: an app's email colours come only from its named palette. Components
// and templates refer to the tokens; the values live in the theme definition.
import test from "node:test";
import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import { createElement as h } from "react";
import ts from "typescript-api";
import * as Email from "../dist/email.js";
import {
  customProperties,
  readSource,
  resolveTokens,
  selectorBody,
} from "./support/css.mjs";
import { contrast } from "./support/color.mjs";

const { emailTheme, renderEmail } = Email;

// The first app's approved palette (6 December 2026, see issue #295).
const APPROVED = {
  primary: "#c2410c",
  primaryHover: "#9a3412",
  onPrimary: "#ffffff",
  link: "#c2410c",
  heading: "#111827",
  text: "#3f3f46",
  mutedText: "#6b6b74",
  border: "#e4e4e7",
  background: "#f4f4f5",
  surface: "#ffffff",
  accent: "#e85d04",
};
// A different colour for every token, so a rendered colour names its token.
const DISTINCT = Object.fromEntries(
  Object.keys(APPROVED).map((token, i) => [
    token,
    `#a1b2${(0x10 + i).toString(16)}`,
  ]),
);

const HREF = "https://hive.example/go";
const product = { productName: "Hive", href: HREF };
const summary = {
  items: [{ name: "Team plan", price: "£480", quantity: 2, meta: "5 seats" }],
  lines: [{ label: "Subtotal", value: "£480" }],
  total: { label: "Total", value: "£480" },
};
/** Every template, and every component in a shell, in `theme`. */
const emails = (theme) => ({
  VerifyEmail: h(Email.VerifyEmail, { ...product, theme, code: "482913" }),
  MagicLink: h(Email.MagicLink, { ...product, theme }),
  PasswordReset: h(Email.PasswordReset, { ...product, theme }),
  Invite: h(Email.Invite, {
    ...product,
    theme,
    inviterName: "Ana",
    message: "Join us",
  }),
  Receipt: h(Email.Receipt, {
    ...product,
    ...summary,
    theme,
    orderNumber: "1",
    date: "6 December 2026",
  }),
  Billing: h(
    Email.Billing,
    {
      productName: "Hive",
      ...summary,
      theme,
      invoiceNumber: "1",
      period: "November 2026",
      dueDate: "8 December 2026",
      action: { label: "Pay now", href: HREF },
    },
    "Note",
  ),
  Notification: h(
    Email.Notification,
    {
      productName: "Hive",
      theme,
      title: "Hi",
      action: { label: "Open", href: HREF },
      preferencesHref: HREF,
    },
    "Body",
  ),
  Welcome: h(
    Email.Welcome,
    {
      productName: "Hive",
      theme,
      action: { label: "Open", href: HREF },
      links: [{ label: "Guides", href: HREF }],
      expiresIn: "30 minutes",
    },
    "Body",
  ),
  components: h(
    Email.EmailShell,
    { preview: "x", theme, footer: "Footer copy" },
    h(Email.EmailHeading, null, "Title"),
    h(Email.EmailHeading, { level: 2 }, "Section"),
    h(Email.EmailText, null, "Body copy"),
    h(Email.EmailText, { tone: "muted" }, "Muted copy"),
    h(Email.EmailText, null, h(Email.EmailLink, { href: HREF }, "A link")),
    h(Email.EmailButton, { href: HREF }, "A button"),
    h(Email.EmailCode, { code: "482913" }),
    h(Email.EmailText, null, h(Email.EmailInlineCode, null, "hive-team")),
    h(Email.EmailCallout, { title: "Aside" }, "Callout copy"),
    h(Email.EmailDivider),
    h(Email.EmailSummary, summary),
  ),
});

/** Every colour the email's inline styles paint, as [property, value]. */
function paints(html) {
  const found = [];
  for (const [, style] of html.matchAll(/style="([^"]*)"/g))
    for (const rule of style.replaceAll("&quot;", "'").split(";")) {
      const [, property, value] = /^([a-z-]+):(.*)$/.exec(rule) ?? [];
      if (property === "color" || property === "background-color")
        found.push([property, value]);
      else if (/^border(?:-(?:top|right|bottom|left))?$/.test(property ?? ""))
        if (value !== "none") found.push([property, value.split(" ").at(-1)]);
    }
  return found;
}
/** The style of the innermost `tag` whose content starts with `content`. */
const styleOf = (html, tag, content) =>
  new RegExp(`<${tag}(?: [^>]*)? style="([^"]*)"[^>]*>${content}`).exec(
    html,
  )?.[1] ?? "";

test("an app's palette sets every named email token", () => {
  const theme = emailTheme(undefined, APPROVED);
  for (const [token, value] of Object.entries(APPROVED))
    assert.equal(theme[token], value, token);
  // The palette wins over the brand it is given with.
  const brand = { light: { primary: "#1d4ed8", surface: "#fafafa" } };
  assert.equal(emailTheme(brand, APPROVED).primary, APPROVED.primary);
  assert.equal(emailTheme(brand, { text: "#333" }).primary, "#1d4ed8");
  assert.equal(emailTheme(brand, { text: "#333" }).text, "#333333");
});

test("without a palette, the named tokens keep today's colours", async () => {
  for (const brand of [
    undefined,
    { light: { primary: "#1d4ed8", paper: "#fafafa", sunken: "#eef6f2" } },
  ]) {
    const theme = emailTheme(brand);
    for (const [token, today] of Object.entries({
      heading: theme.ink,
      text: theme.ink,
      mutedText: theme.muted,
      border: theme.line,
      background: theme.sunken,
    }))
      assert.equal(theme[token], today, token);
  }
  const light = customProperties(
    selectorBody(
      await readSource("src/tokens.css"),
      '[data-mortar-brand="neutral"]',
    ),
  );
  assert.equal(emailTheme().primaryHover, light["m-brand-l-primary-hover"]);
});

test("primaryHover comes from the brand, or derives as in tokens.css", async () => {
  assert.equal(
    emailTheme({ light: { primary: "#1d4ed8", primaryHover: "#1e3a8a" } })
      .primaryHover,
    "#1e3a8a",
  );
  const css = await readSource("src/tokens.css");
  const tokens = resolveTokens({
    ...customProperties(selectorBody(css, '[data-mortar-appearance="light"]')),
    "m-brand-l-primary": "#1d4ed8",
  });
  assert.equal(
    emailTheme({ light: { primary: "#1d4ed8" } }).primaryHover,
    tokens["m-primary-hover"],
  );
});

test("the older token names follow the palette", () => {
  const theme = emailTheme(undefined, DISTINCT);
  for (const [older, token] of Object.entries({
    ink: "text",
    secondary: "text",
    muted: "mutedText",
    line: "border",
    sunken: "background",
  }))
    assert.equal(theme[older], DISTINCT[token], `${older} is ${token}`);
});

test("palette colours must be literal and opaque, like a brand's", () => {
  for (const value of ["var(--brand)", "rgb(0 0 0 / 0.5)", "red; x: y"])
    assert.throws(
      () => emailTheme(undefined, { text: value }),
      /Mortar email colours must be literal and opaque, for palette\.text/,
      value,
    );
});

test("a very long invalid colour is rejected quickly", () => {
  // Number patterns that backtrack take many seconds on this input.
  const digits = "9".repeat(200_000);
  for (const value of [`rgb(${digits}x 0 0)`, `hsl(${digits}x 0% 0%)`]) {
    const start = performance.now();
    assert.throws(
      () => emailTheme(undefined, { text: value }),
      /must be literal and opaque, for palette\.text/,
    );
    assert.ok(performance.now() - start < 1000, value.slice(0, 4));
  }
});

test("every email paints only palette colours", async () => {
  const names = new Map(Object.entries(DISTINCT).map(([k, v]) => [v, k]));
  for (const [name, element] of Object.entries(
    emails(emailTheme(undefined, DISTINCT)),
  )) {
    const { html } = await renderEmail(element);
    const painted = paints(html);
    assert.ok(painted.length > 5, `${name} paints colours`);
    for (const [property, value] of painted)
      assert.ok(names.has(value), `${name} paints ${property}:${value}`);
    for (const [property, value] of painted)
      if (property === "color")
        assert.notEqual(names.get(value), "accent", "accent is never text");
    // No hover in a mail client: primaryHover is for web previews.
    assert.ok(!html.includes(DISTINCT.primaryHover), name);
    assert.doesNotMatch(html, /<style|:hover/);
  }
});

test("each part of an email uses its own token", async () => {
  const { html } = await renderEmail(
    emails(emailTheme(undefined, DISTINCT)).components,
  );
  const t = DISTINCT;
  for (const [part, style, expected] of [
    ["page", styleOf(html, "body", ""), `background-color:${t.background}`],
    ["title", styleOf(html, "h1", "Title"), `color:${t.heading}`],
    ["section", styleOf(html, "h2", "Section"), `color:${t.heading}`],
    ["text", styleOf(html, "p", "Body copy"), `color:${t.text}`],
    ["muted", styleOf(html, "p", "Muted copy"), `color:${t.mutedText}`],
    ["footer", styleOf(html, "p", "Footer copy"), `color:${t.mutedText}`],
    ["link", styleOf(html, "a", "A link"), `color:${t.link}`],
    ["link", styleOf(html, "a", "A link"), "text-decoration:underline"],
    ["button", styleOf(html, "a", "<span>"), `background-color:${t.primary}`],
    ["button", styleOf(html, "a", "<span>"), `color:${t.onPrimary}`],
    ["divider", styleOf(html, "hr", ""), `border-top:1px solid ${t.border}`],
  ])
    assert.ok(
      `;${style};`.includes(`;${expected};`),
      `${part} has ${expected}: ${style}`,
    );
  assert.ok(
    html.includes(
      `background-color:${t.surface};border:1px solid ${t.border};border-radius:12px`,
    ),
    "the card is surface with a border",
  );
});

test("every text token reaches 4.5:1 on both the background and the surface", () => {
  for (const [name, theme] of Object.entries({
    approved: emailTheme(undefined, APPROVED),
    neutral: emailTheme(),
  })) {
    const pairs = ["heading", "text", "mutedText", "link"].flatMap((text) => [
      [text, "background"],
      [text, "surface"],
    ]);
    // A button's label sits on the button, not on the page.
    pairs.push(["onPrimary", "primary"], ["onPrimary", "primaryHover"]);
    for (const [text, fill] of pairs) {
      assert.ok(theme[text] && theme[fill], `${name} has ${text} and ${fill}`);
      const ratio = contrast(theme[text], theme[fill]);
      assert.ok(
        ratio >= 4.5,
        `${name}: ${text} on ${fill} is ${ratio.toFixed(2)}:1`,
      );
    }
  }
});

/**
 * Hex colours in a source file's strings, templates and JSX text. Comments
 * don't count, so an issue number such as #295 is fine there.
 */
function hexColours(source) {
  const found = [];
  const visit = (node) => {
    if (
      ts.isStringLiteralLike(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddleOrTemplateTail(node) ||
      ts.isJsxText(node)
    )
      found.push(
        ...(node.text.match(
          /(?<![\w&])#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})(?![\w-])/gi,
        ) ?? []),
      );
    ts.forEachChild(node, visit);
  };
  visit(
    ts.createSourceFile(
      "email.tsx",
      source,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    ),
  );
  return found;
}

test("no email component or template contains a hex colour", async () => {
  // Every email source file, including ones added later. Only the theme
  // definition holds colour values.
  const files = (await readdir(new URL("../src/", import.meta.url))).filter(
    (file) => /^email.*\.tsx?$/.test(file) && file !== "email-theme.ts",
  );
  for (const file of ["email-components.tsx", "email-templates.tsx"])
    assert.ok(files.includes(file), file);
  for (const file of files)
    assert.deepEqual(
      hexColours(await readSource(`src/${file}`)),
      [],
      `src/${file}: use a theme token`,
    );
});

test("the hex check finds a colour wherever one can be written", () => {
  for (const [source, expected] of [
    ['const a = { color: "#fff" };', ["#fff"]],
    ["const a = `1px solid #E4E4E7`;", ["#E4E4E7"]],
    ["const a = `${w} solid #e4e4e7 ${x} #abcd ${y} #11223344`;", 3],
    ['const a = <td bgcolor="#c2410c" />;', ["#c2410c"]],
    ["const a = <style>a {'{'}color:#000{'}'}</style>;", ["#000"]],
    ["// see #295\n/* #ffffff */ const a = theme.text;", []],
    ['const a = "https://hive.example/roadmap#c42x &#039;";', []],
  ]) {
    const found = hexColours(source);
    if (typeof expected === "number") assert.equal(found.length, expected);
    else assert.deepEqual(found, expected, source);
  }
});
