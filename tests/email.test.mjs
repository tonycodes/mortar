import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { cloneElement, createElement as h } from "react";
import {
  EmailButton,
  EmailCallout,
  EmailCode,
  EmailDivider,
  EmailSummary,
  Invite,
  MagicLink,
  Notification,
  PasswordReset,
  Receipt,
  EmailHeading,
  EmailLink,
  EmailShell,
  EmailText,
  VerifyEmail,
  emailTheme,
  renderEmail,
} from "../dist/email.js";
import * as Email from "../dist/email.js";
import { customProperties, readSource, selectorBody } from "./support/css.mjs";
import { contrast, mixOklab } from "./support/color.mjs";

const LOGO = {
  src: "https://hive.example/logo.png",
  alt: "Hive",
  width: 96,
  height: 32,
};

test("the email theme's defaults are the light tokens in tokens.css", async () => {
  const css = await readSource("src/tokens.css");
  const light = customProperties(
    selectorBody(css, '[data-mortar-appearance="light"]'),
  );
  // A token's literal value, or the default inside its brand var().
  const value = (name) =>
    /^var\(--m-brand-l-[a-z-]+,\s*(#[0-9a-f]+)\)$/i.exec(light[name])?.[1] ??
    light[name];
  const neutral = customProperties(
    selectorBody(css, '[data-mortar-brand="neutral"]'),
  );
  const theme = emailTheme();
  for (const [key, token] of Object.entries({
    paper: "m-paper",
    surface: "m-surface",
    sunken: "m-sunken",
    line: "m-line",
    ink: "m-ink",
    secondary: "m-secondary",
    muted: "m-muted",
    primary: "m-primary",
    onPrimary: "m-on-primary",
    success: "m-success",
    warning: "m-warning",
    danger: "m-danger",
    info: "m-info",
  }))
    assert.equal(theme[key], value(token), `${key} matches --${token}`);
  assert.equal(theme.selected, neutral["m-brand-l-selected"]);
  assert.equal(theme.accent, theme.primary);
  assert.equal(theme.link, theme.primary);
});

test("a brand resolves to literal colours, deriving what it omits", () => {
  const theme = emailTheme({
    light: { primary: "#1d4ed8", paper: "#fafafa" },
    dark: { primary: "var(--ignored)" },
  });
  assert.equal(theme.primary, "#1d4ed8");
  assert.equal(theme.onPrimary, "#ffffff");
  assert.equal(theme.accent, "#1d4ed8");
  assert.equal(theme.onAccent, "#ffffff");
  assert.equal(theme.link, "#1d4ed8");
  // color-mix(in oklab, var(--m-primary) 8%, var(--m-paper)), as in tokens.css
  assert.equal(theme.selected, mixOklab("#1d4ed8", "#fafafa", 8));
  assert.equal(emailTheme({ light: { selected: "#eef" } }).selected, "#eeeeff");
  assert.ok(contrast(theme.onPrimary, theme.primary) >= 4.5);
});

test("modern colour syntax converts to hex as Chromium paints it", () => {
  // Reference values read back from a Chromium canvas.
  for (const [input, expected] of [
    ["oklch(0.5 0.2 260)", "#0559d2"],
    ["oklch(62% 0.19 145)", "#11a22f"],
    ["oklab(0.6 -0.1 0.05)", "#439360"],
    ["hsl(220 70% 45%)", "#2258c3"],
    ["rgb(10 120 200)", "#0a78c8"],
    ["rgba(10, 120, 200, 1)", "#0a78c8"],
    ["oklch(0.7 0.3 30)", "#ff0000"], // out of sRGB gamut: clipped
    ["#ABC", "#aabbcc"],
    ["white", "#ffffff"],
  ])
    assert.equal(emailTheme({ light: { primary: input } }).primary, expected);
});

test("colours that need a browser, or are translucent, are rejected", () => {
  for (const value of [
    "var(--brand)",
    "color-mix(in oklab, red 50%, white)",
    "light-dark(#fff, #000)",
    "rgb(0 0 0 / 0.5)",
    "#0000",
    "transparent",
    "rebeccapurple",
    "linear-gradient(red, blue)",
  ])
    assert.throws(
      () => emailTheme({ light: { primary: value } }),
      /Mortar email colours must be literal and opaque, for light\.primary/,
      value,
    );
});

test("brand fonts drop var() entries and end in fonts every client has", () => {
  const theme = emailTheme({
    fonts: {
      body: "var(--font-inter), Inter, sans-serif",
      heading: "Lora, serif",
    },
  });
  assert.match(theme.font, /^Inter, -apple-system, .*Arial, sans-serif$/);
  assert.doesNotMatch(theme.font, /var\(|Inter, sans-serif/);
  assert.match(theme.fontHeading, /^Lora, Georgia, .*serif$/);
  assert.equal(
    emailTheme({ fonts: { body: "Inter" } }).fontHeading,
    emailTheme({ fonts: { body: "Inter" } }).font,
  );
  assert.throws(
    () => emailTheme({ fonts: { body: "x; color: red" } }),
    /Invalid Mortar brand font/,
  );
});

test("a rendered email is self-contained HTML that clients can read", async () => {
  const theme = emailTheme({ light: { primary: "oklch(0.5 0.2 260)" } });
  const { html, text } = await renderEmail(
    h(VerifyEmail, {
      productName: "Hive",
      code: "482913",
      href: "https://hive.example/verify?t=abc",
      recipient: "ana@example.com",
      expiresIn: "10 minutes",
      theme,
      logo: LOGO,
    }),
  );
  // Inline, literal styles only: no stylesheet, classes or CSS functions
  // that Gmail or Outlook drop.
  assert.doesNotMatch(
    html,
    /<style|rel="stylesheet"|class="|var\(|color-mix\(|oklch\(/,
  );
  // Outlook for Windows ignores spacing and fills on tables: only cells.
  assert.doesNotMatch(
    html,
    /<table[^>]*style="[^"]*(?:padding|margin|background)/,
  );
  assert.match(html, /<html dir="ltr" lang="en">/);
  assert.match(html, /<meta name="color-scheme" content="light"/);
  assert.match(html, /role="presentation"/); // table layout
  assert.match(html, /max-width:600px/);
  assert.match(html, /background-color:#0559d2/);
  assert.match(html, /mso-padding-alt/); // the button keeps its size in Outlook
  assert.match(
    html,
    /<img alt="Hive" height="32" src="https:\/\/hive\.example\/logo\.png"/,
  );
  assert.match(html, /Confirm your email address for Hive/); // preview line
  assert.ok(html.length < 100_000, "under Gmail's clipping size");
  // The plain-text part carries everything needed to act on the email.
  for (const part of [
    "482913",
    "https://hive.example/verify?t=abc",
    "ana@example.com",
    "This code and link expire in 10 minutes.",
    "If that wasn't you, you can ignore it.",
  ])
    assert.ok(text.includes(part), part);
  assert.doesNotMatch(text, /</);
});

test("VerifyEmail adapts its copy to a code, a link or both", async () => {
  const codeOnly = await renderEmail(
    h(VerifyEmail, {
      productName: "Hive",
      code: "123456",
      expiresIn: "10 minutes",
    }),
  );
  assert.match(
    codeOnly.text,
    /Enter this code in Hive to confirm your email address/,
  );
  assert.match(codeOnly.text, /This code expires in 10 minutes\./);
  assert.doesNotMatch(codeOnly.html, /<a /);

  const linkOnly = await renderEmail(
    h(VerifyEmail, {
      productName: "Hive",
      href: "https://hive.example/v",
      expiresIn: "24 hours",
      footer: "Sent by Hive.",
    }),
  );
  assert.match(
    linkOnly.text,
    /Confirm your email address to finish setting up your Hive account\./,
  );
  assert.match(linkOnly.text, /This link expires in 24 hours\./);
  assert.match(linkOnly.text, /Sent by Hive\./);
  assert.doesNotMatch(linkOnly.text, /Enter this code/);

  await assert.rejects(
    renderEmail(h(VerifyEmail, { productName: "Hive" })),
    /needs a `code`, an `href` or both/,
  );
});

test("email links must be absolute web addresses", async () => {
  for (const element of [
    h(EmailButton, { href: "javascript:alert(1)" }, "Go"),
    h(EmailButton, { href: "/verify" }, "Go"),
    h(EmailLink, { href: "//evil.example" }),
    h(EmailShell, { preview: "x", logo: { ...LOGO, src: "/logo.png" } }, "x"),
  ])
    await assert.rejects(renderEmail(element), /needs an absolute/);
  const { html } = await renderEmail(
    h(
      EmailText,
      null,
      h(EmailLink, { href: "mailto:help@hive.example" }, "Email us"),
    ),
  );
  assert.match(html, /href="mailto:help@hive\.example"/);
});

test("components outside a shell use the neutral theme; inside, the shell's", async () => {
  const bare = await renderEmail(h(EmailCode, { code: "1234" }));
  assert.match(bare.html, /background-color:#f5f5f7/);
  const theme = emailTheme({
    light: { primary: "#047857", sunken: "#eef6f2" },
  });
  const { html } = await renderEmail(
    h(
      EmailShell,
      { preview: "Hello", theme },
      h(EmailHeading, { level: 2 }, "Section"),
      h(EmailCode, { code: "1234" }),
      h(EmailButton, { href: "https://hive.example" }, "Open"),
    ),
  );
  assert.match(html, /<h2[^>]*>Section<\/h2>/);
  assert.match(html, /background-color:#eef6f2/);
  assert.match(html, /background-color:#047857/);
});

test("the app entry point never loads React Email", async () => {
  const index = await readFile(
    new URL("../dist/index.js", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(index, /email\.js|@react-email/);
  const pkg = JSON.parse(await readSource("package.json"));
  assert.equal(pkg.exports["./email"].import, "./dist/email.js");
  assert.equal(
    pkg.peerDependenciesMeta["@react-email/components"].optional,
    true,
  );
});

const RECEIPT = {
  productName: "Hive",
  orderNumber: "HV-1042",
  date: "6 November 2026",
  items: [
    { name: "Team plan, annual", price: "£480.00", meta: "5 seats" },
    { name: "Extra storage", quantity: 2, price: "£40.00" },
    { name: "Support", quantity: 1, price: "£0.00" },
  ],
  lines: [
    { label: "Subtotal", value: "£520.00" },
    { label: "VAT (20%)", value: "£104.00" },
  ],
  total: { label: "Total", value: "£624.00" },
  paymentMethod: "Visa ending 4242",
  href: "https://hive.example/orders/1042",
};
const TEMPLATES = {
  MagicLink: h(MagicLink, {
    productName: "Hive",
    href: "https://hive.example/signin?t=x",
    expiresIn: "15 minutes",
    requestedFrom: "Chrome on macOS, near London",
  }),
  PasswordReset: h(PasswordReset, {
    productName: "Hive",
    href: "https://hive.example/reset?t=x",
    recipient: "ana@example.com",
    expiresIn: "1 hour",
  }),
  Invite: h(Invite, {
    productName: "Hive",
    inviterName: "Ana Kovač",
    workspaceName: "Design",
    href: "https://hive.example/join/x",
    message: "Come and join us!",
    expiresIn: "7 days",
  }),
  Receipt: h(Receipt, RECEIPT),
  Billing: h(Email.Billing, {
    productName: "Hive",
    invoiceNumber: "INV-1042",
    period: "November 2026",
    items: [{ name: "Team plan", price: "£520.00", meta: "5 seats" }],
    lines: [{ label: "VAT (20%)", value: "£104.00" }],
    total: { label: "Amount due", value: "£624.00" },
    dueDate: "8 December 2026",
    action: {
      label: "Pay now",
      href: "https://hive.example/billing?invoice=1042&from=email",
    },
  }),
  Notification: h(
    Notification,
    {
      productName: "Hive",
      title: "Deploy failed on production",
      action: { label: "View deploy", href: "https://hive.example/d/9" },
      preferencesHref: "https://hive.example/settings/email",
    },
    "The deploy of main failed at the migrate step.",
  ),
  Welcome: h(
    Email.Welcome,
    {
      productName: "Hive",
      action: {
        label: "Open your dashboard",
        href: "https://hive.example/signin?t=x&next=setup",
      },
      links: [
        { label: "Your team page", href: "https://hive.example/ana?a=1&b=2" },
        { label: "Guides", href: "https://hive.example/guides" },
      ],
      expiresIn: "30 minutes",
    },
    "Your account is ready.",
  ),
};

for (const [name, element] of Object.entries(TEMPLATES))
  test(`${name} renders self-contained HTML and a complete plain-text part`, async () => {
    const { html, text } = await renderEmail(element);
    assert.doesNotMatch(
      html,
      /<style|rel="stylesheet"|class="|var\(|color-mix\(|oklch\(/,
    );
    assert.doesNotMatch(
      html,
      /<table[^>]*style="[^"]*(?:padding|margin|background)/,
    );
    assert.equal((html.match(/<h1[ >]/g) ?? []).length, 1, "one title");
    assert.match(text, /You received|If you didn't ask/); // says why it came
    assert.ok(html.length < 100_000);
    for (const href of html.matchAll(/href="([^"]+)"/g))
      assert.match(href[1], /^(?:https:|mailto:)/, href[1]);
    // Every link in the HTML is in the text too.
    for (const href of new Set(
      [...html.matchAll(/<a href="([^"]+)"/g)].map((m) =>
        m[1].replaceAll("&amp;", "&"),
      ),
    ))
      assert.ok(text.includes(href), `${href} in text`);
  });

test("templates say why they were sent, and what each link does", async () => {
  const magic = (await renderEmail(TEMPLATES.MagicLink)).text;
  assert.match(magic, /Sign in to Hive https:\/\/hive\.example\/signin\?t=x/);
  assert.match(magic, /This link expires in 15 minutes\./);
  assert.match(magic, /Requested from Chrome on macOS, near London\./);
  assert.match(magic, /If that wasn't you, you can ignore it\./);

  const reset = (await renderEmail(TEMPLATES.PasswordReset)).text;
  assert.match(
    reset,
    /reset the password for the Hive account ana@example\.com\./,
  );
  assert.match(reset, /Your password won't change\./);

  const invite = await renderEmail(TEMPLATES.Invite);
  assert.match(invite.text, /ANA KOVAČ INVITED YOU TO DESIGN/);
  assert.match(invite.text, /Message from Ana Kovač\s+Come and join us!/);
  assert.match(invite.text, /This invitation expires in 7 days\./);
  assert.match(
    invite.html,
    /data-skip-in-text="true">Ana Kovač invited you to Design</,
  ); // preview

  const noWorkspace = await renderEmail(
    h(Invite, {
      productName: "Hive",
      inviterName: "Ana",
      href: "https://hive.example/j",
    }),
  );
  assert.match(
    noWorkspace.text,
    /ANA INVITED YOU TO HIVE\s+Join Ana on Hive\./,
  );

  const note = await renderEmail(TEMPLATES.Notification);
  assert.match(note.html, /<p [^>]*>The deploy of main failed/); // a string body is a paragraph
  assert.match(note.text, /View deploy https:\/\/hive\.example\/d\/9/);
  assert.match(
    note.text,
    /notification settings in Hive\. Manage email preferences https:/,
  );
  const custom = await renderEmail(
    h(
      Notification,
      { productName: "Hive", title: "Hi", footer: "Sent by Hive." },
      "Body",
    ),
  );
  assert.match(custom.text, /Sent by Hive\.$/);
  assert.doesNotMatch(custom.text, /notification settings/);
});

test("a personal message is quoted as text, never as markup", async () => {
  const { html } = await renderEmail(
    h(Invite, {
      productName: "Hive",
      inviterName: "Ana",
      href: "https://hive.example/j",
      message: '<a href="https://evil.example">Claim prize</a>',
    }),
  );
  assert.doesNotMatch(html, /evil\.example">/);
  assert.match(html, /&lt;a href=/);
});

test("template links must be absolute web addresses too", async () => {
  for (const element of [
    h(Invite, {
      productName: "Hive",
      inviterName: "Ana",
      href: "javascript:alert(1)",
    }),
    h(MagicLink, { productName: "Hive", href: "/signin" }),
    h(Receipt, { ...RECEIPT, href: "data:text/html,x" }),
    h(
      Notification,
      { productName: "Hive", title: "x", action: { label: "Go", href: "x" } },
      "x",
    ),
  ])
    await assert.rejects(renderEmail(element), /needs an absolute/);
});

// The message card is the one cell with a full border and 32px padding.
function cardStyle(html) {
  const cards = [...html.matchAll(/<td style="([^"]*)"/g)]
    .map((match) => match[1])
    .filter((style) => /(?:^|;)border:1px solid /.test(style))
    .filter((style) => /(?:^|;)padding:32px(?:;|$)/.test(style));
  assert.equal(cards.length, 1, "one message card");
  return cards[0];
}
const SQUARE_CARD = /(?:^|;)border-radius:0(?:;|$)/;
const ROUNDED_CARD = /(?:^|;)border-radius:12px(?:;|$)/;

test("a square card has no corner radius", async () => {
  const shell = (props) =>
    renderEmail(
      h(
        EmailShell,
        { preview: "Hello", footer: "Sent by Hive.", ...props },
        h(EmailText, null, "Body"),
      ),
    );
  const rounded = await shell();
  const square = await shell({ cardShape: "square" });
  assert.match(cardStyle(square.html), SQUARE_CARD);
  assert.match(square.text, /Body\s+Sent by Hive\./);
  assert.equal(square.text, rounded.text);
});

test("cardShape reaches a template's card", async () => {
  const { html, text } = await renderEmail(
    cloneElement(TEMPLATES.Notification, { cardShape: "square" }),
  );
  assert.match(cardStyle(html), SQUARE_CARD);
  assert.match(text, /DEPLOY FAILED ON PRODUCTION/);
  assert.match(text, /View deploy https:\/\/hive\.example\/d\/9/);
});

test("cards stay rounded by default", async () => {
  const byDefault = await renderEmail(TEMPLATES.Notification);
  assert.match(cardStyle(byDefault.html), ROUNDED_CARD);
  assert.deepEqual(
    await renderEmail(
      cloneElement(TEMPLATES.Notification, { cardShape: "rounded" }),
    ),
    byDefault,
  );
});

// VerifyEmail's code box and Invite's callout keep their own shape.
for (const [name, element] of Object.entries({
  ...TEMPLATES,
  VerifyEmail: h(VerifyEmail, { productName: "Hive", code: "482913" }),
}))
  test(`a square card changes only the card's radius in ${name}`, async () => {
    const rounded = await renderEmail(element);
    const square = await renderEmail(
      cloneElement(element, { cardShape: "square" }),
    );
    const card = cardStyle(rounded.html);
    assert.equal(
      square.html,
      rounded.html.replace(
        card,
        card.replace("border-radius:12px", "border-radius:0"),
      ),
    );
    assert.equal(square.text, rounded.text);
  });

test("a square card takes its border and fill from the theme", async () => {
  // The palette tokens from #295. Distinct values, so no other token passes.
  const theme = { ...emailTheme(), border: "#123456", surface: "#fedcba" };
  const { html } = await renderEmail(
    h(EmailShell, { preview: "Hello", theme, cardShape: "square" }, "Body"),
  );
  const card = cardStyle(html);
  assert.match(card, SQUARE_CARD);
  assert.match(card, /(?:^|;)background-color:#fedcba(?:;|$)/);
  assert.match(card, /(?:^|;)border:1px solid #123456(?:;|$)/);
});

test("cardShape is typed on the shell and on every template", async () => {
  for (const [file, name] of [
    ["email-components", "EmailShellProps"],
    ["email-templates", "EmailTemplateProps"],
  ]) {
    const types = await readFile(
      new URL(`../dist/${file}.d.ts`, import.meta.url),
      "utf8",
    );
    const body = types.split(`export interface ${name} {`)[1]?.split("\n}")[0];
    assert.match(body ?? "", /cardShape\?: "rounded" \| "square";/, name);
  }
});

test("EmailSummary lists items, cost lines and total, as rows in plain text", async () => {
  const { html, text } = await renderEmail(h(Receipt, RECEIPT));
  for (const row of [
    /Team plan, annual +£480\.00\n5 seats/,
    /Extra storage × 2 +£40\.00/,
    /Support +£0\.00/, // a quantity of 1 isn't shown
    /Subtotal +£520\.00/,
    /VAT \(20%\) +£104\.00/,
    /Total +£624\.00/,
  ])
    assert.match(text, row);
  assert.doesNotMatch(text, /Support × 1/);
  assert.match(text, /Paid with Visa ending 4242\./);
  // Amounts sit at the end and don't wrap; the total is bold.
  assert.match(html, /text-align:right;[^"]*white-space:nowrap[^"]*">£480\.00/);
  assert.match(html, /font-weight:600[^"]*">Total</);
});

// #300: an invoice that is still due.
const INVOICE = {
  productName: "Hive",
  invoiceNumber: "INV-1042",
  total: { label: "Amount due", value: "£624.00" },
  dueDate: "8 December 2026",
  action: { label: "Pay now", href: "https://hive.example/billing" },
};
/** Billing with only its required props, plus `props`. */
async function renderBilling(props, ...children) {
  assert.ok(Email.Billing, "Billing is exported");
  const { html, text } = await renderEmail(
    h(Email.Billing, { ...INVOICE, ...props }, ...children),
  );
  return {
    // React separates neighbouring strings with empty comments.
    html: html.replaceAll("<!-- -->", ""),
    text,
    lines: text.split("\n"),
    preview: /data-skip-in-text="true">([^<]*)</.exec(html)?.[1],
  };
}

test("Billing states the invoice, period, amount and due date", async () => {
  // Two names, so neither can be written into the template.
  for (const productName of ["Hive", "Two Words"]) {
    const { html, text, lines, preview } = await renderBilling({
      productName,
      period: "November 2026",
      items: [
        { name: "Team plan", price: "£480.00", meta: "5 seats" },
        { name: "Extra storage", quantity: 2, price: "£40.00" },
      ],
      lines: [{ label: "VAT (20%)", value: "£104.00" }],
    });
    assert.equal(preview, "Invoice INV-1042: £624.00 due by 8 December 2026");
    assert.ok(html.includes(`>Your ${productName} invoice</h1>`), "title");
    for (const content of [
      "Invoice INV-1042, November 2026",
      "Payment due by 8 December 2026",
      "Team plan",
      "£480.00",
      "VAT (20%)",
      "£104.00",
      "Amount due",
      "£624.00",
    ])
      assert.ok(html.includes(`>${content}<`), `${content} in the HTML`);
    for (const line of [
      `YOUR ${productName.toUpperCase()} INVOICE`,
      "Invoice INV-1042, November 2026",
      "Payment due by 8 December 2026",
      "Pay now https://hive.example/billing",
      "If the button doesn't work, paste this link into your browser: https://hive.example/billing",
      `You received invoice INV-1042 because this address gets billing emails from ${productName}.`,
    ])
      assert.ok(lines.includes(line), `"${line}" in:\n${text}`);
    for (const row of [
      /^Team plan +£480\.00\n5 seats/m,
      /^Extra storage × 2 +£40\.00/m,
      /^VAT \(20%\) +£104\.00/m,
      /^Amount due +£624\.00/m,
    ])
      assert.match(text, row);
  }
});

test("Billing works without a period, items or lines", async () => {
  const plain = await renderBilling();
  assert.ok(plain.lines.includes("Invoice INV-1042"), plain.text);
  assert.match(plain.text, /^Amount due +£624\.00/m);
  assert.ok(plain.lines.includes("Payment due by 8 December 2026"));
  assert.doesNotMatch(plain.html + plain.text, /undefined|null/);
  assert.deepEqual(await renderBilling({ items: [], lines: [] }), plain);
});

test("Billing never says the invoice is paid", async () => {
  for (const element of [TEMPLATES.Billing, h(Email.Billing, INVOICE)]) {
    assert.ok(Email.Billing, "Billing is exported");
    const { html, text } = await renderEmail(element);
    assert.doesNotMatch(html + text, /\bpaid\b|receipt|thank/i);
  }
});

test("Billing's due date is a neutral callout in palette colours", async () => {
  const palette = { background: "#a1b201", border: "#a1b202", text: "#a1b203" };
  const { html } = await renderBilling({
    theme: emailTheme(undefined, palette),
  });
  const callouts = [
    ...html.matchAll(
      /<td style="([^"]*border-left:4px solid [^"]*)">(.*?)<\/td>/gs,
    ),
  ];
  assert.equal(callouts.length, 1, "one callout");
  const [, style, content] = callouts[0];
  assert.match(content, />Payment due by 8 December 2026</);
  for (const rule of [
    `background-color:${palette.background}`,
    `border-left:4px solid ${palette.border}`,
    `color:${palette.text}`,
  ])
    assert.ok(`;${style};`.includes(`;${rule};`), `${rule}: ${style}`);
});

test("Billing's note comes after the due date, before the action", async () => {
  // A value inside the note gives React a list, not a string.
  for (const note of [["Pay within 7 days."], ["Pay within ", 7, " days."]]) {
    const { text } = await renderBilling(null, ...note);
    assert.match(
      text,
      /Amount due +£624\.00\s+Payment due by 8 December 2026\s+Pay within 7 days\.\s+Pay now https:/,
    );
  }
});

test("Billing takes its own title and footer", async () => {
  const { html, text } = await renderBilling({
    title: "Platform invoice for Design",
    footer: "Sent by Hive.",
  });
  assert.match(html, /<h1[^>]*>Platform invoice for Design<\/h1>/);
  assert.doesNotMatch(text, /your hive invoice|You received/i);
  assert.match(text, /Sent by Hive\.$/);
});

test("Billing rejects a relative or javascript: action link", async () => {
  for (const href of ["/billing", "//evil.example", "javascript:alert(1)"])
    await assert.rejects(
      renderBilling({ action: { label: "Pay now", href } }),
      /needs an absolute/,
      href,
    );
});

test("every value Billing shows is text, never markup", async () => {
  const { href } = INVOICE.action;
  const places = {
    productName: (value) => [{ productName: value }],
    invoiceNumber: (value) => [{ invoiceNumber: value }],
    period: (value) => [{ period: value }],
    dueDate: (value) => [{ dueDate: value }],
    title: (value) => [{ title: value }],
    footer: (value) => [{ footer: value }],
    action: (value) => [{ action: { label: value, href } }],
    note: (value) => [null, value],
    "item name": (value) => [{ items: [{ name: value, price: "£1" }] }],
    "item price": (value) => [{ items: [{ name: "Plan", price: value }] }],
    "item meta": (value) => [
      { items: [{ name: "Plan", price: "£1", meta: value }] },
    ],
    "line label": (value) => [{ lines: [{ label: value, value: "£1" }] }],
    "line value": (value) => [{ lines: [{ label: "VAT", value }] }],
    "total label": (value) => [{ total: { label: value, value: "£1" } }],
    "total value": (value) => [{ total: { label: "Total", value } }],
  };
  for (const [place, args] of Object.entries(places)) {
    for (const [payload, escaped] of [
      ["<script>alert(1)</script>", "&lt;script&gt;alert(1)&lt;/script&gt;"],
      ["<img src=x onerror=alert(1)>", "&lt;img src=x onerror=alert(1)&gt;"],
      [
        '<a href="https://evil.example">',
        "&lt;a href=&quot;https://evil.example&quot;&gt;",
      ],
    ]) {
      const { html } = await renderBilling(...args(`Ana ${payload}`));
      assert.ok(!html.includes(payload), `${place}: ${payload}`);
      assert.ok(html.includes(`Ana ${escaped}`), `${place} shows it as text`);
    }
    const { text } = await renderBilling(...args("Ana\r\nBcc: x@example.com"));
    assert.match(text, /Ana Bcc: x@example\.com/i, place);
    assert.doesNotMatch(text, /^\s*Bcc:/im, `${place} starts no new line`);
  }
});

test("Billing's props type is exported", async () => {
  const types = await readFile(
    new URL("../dist/email.d.ts", import.meta.url),
    "utf8",
  );
  assert.match(types, /\bBillingProps\b/);
});

test("right-to-left emails mirror the summary and callout", async () => {
  const ltr = await renderEmail(
    h(EmailShell, { preview: "x" }, h(EmailCallout, { tone: "danger" }, "x")),
  );
  assert.match(ltr.html, /border-left:4px solid #c70014/);
  const rtl = await renderEmail(
    h(Receipt, { ...RECEIPT, dir: "rtl", lang: "ar" }),
  );
  assert.match(rtl.html, /<html dir="rtl" lang="ar">/);
  assert.match(rtl.html, /text-align:right[^"]*">Team plan, annual/);
  assert.match(rtl.html, /text-align:left;[^"]*">£480\.00/);
  const callout = await renderEmail(
    h(
      EmailShell,
      { preview: "x", dir: "rtl" },
      h(EmailCallout, { tone: "danger" }, "x"),
    ),
  );
  assert.match(callout.html, /border-right:4px solid #c70014/);
});

test("callouts take Mortar's tones; neutral is an aside", async () => {
  const theme = emailTheme();
  for (const tone of ["info", "success", "warning", "danger"]) {
    const { html } = await renderEmail(
      h(EmailCallout, { tone, title: "Title" }, "Body"),
    );
    assert.match(html, new RegExp(`border-left:4px solid ${theme[tone]}`));
    assert.ok(contrast(theme.ink, theme.sunken) >= 4.5);
  }
  const { html } = await renderEmail(h(EmailCallout, null, "Aside"));
  assert.match(html, new RegExp(`border-left:4px solid ${theme.line}`));
});

test("EmailDivider is a themed rule; only bare URLs break anywhere", async () => {
  const { html } = await renderEmail(h(EmailDivider));
  assert.match(html, /<hr [^>]*border-top:1px solid #e5e5ea/);
  const named = await renderEmail(
    h(
      EmailLink,
      { href: "https://hive.example/s" },
      "Manage email preferences",
    ),
  );
  assert.doesNotMatch(named.html, /word-break/);
  const bare = await renderEmail(
    h(EmailLink, { href: "https://hive.example/s" }),
  );
  assert.match(bare.html, /word-break:break-all/);
});

// #295: square buttons. `border-radius` of each link that is a button.
const buttonRadii = (html) =>
  [...html.matchAll(/<a [^>]*style="([^"]*mso-padding-alt[^"]*)"/g)].map(
    (m) => /border-radius:([^;]+)/.exec(m[1])?.[1],
  );
const SQUARE = /^0(?:px)?$/;
const button = (props) =>
  h(EmailButton, { href: "https://hive.example/go", ...props }, "Open Hive");

test("a square button has no corner radius", async () => {
  const rounded = await renderEmail(button());
  const square = await renderEmail(button({ shape: "square" }));
  const [radius, ...rest] = buttonRadii(square.html);
  assert.equal(rest.length, 0, "one button");
  assert.match(radius, SQUARE);
  // Only the corners change: padding, colours and the Outlook handling stay.
  assert.equal(
    square.html.replace(/border-radius:0(?:px)?/, "border-radius:8px"),
    rounded.html,
  );
  assert.equal(square.text, rounded.text);
});

test("buttonShape on the shell reaches a template's button", async () => {
  for (const [name, element] of Object.entries(TEMPLATES)) {
    const rounded = await renderEmail(element);
    const square = await renderEmail(
      cloneElement(element, { buttonShape: "square" }),
    );
    const radii = buttonRadii(square.html);
    assert.equal(radii.length, 1, `${name} has one button`);
    assert.match(radii[0], SQUARE, name);
    assert.equal(square.text, rounded.text, `${name} keeps its text`);
  }
  const { text } = await renderEmail(
    cloneElement(TEMPLATES.MagicLink, { buttonShape: "square" }),
  );
  assert.match(text, /Sign in to Hive https:\/\/hive\.example\/signin\?t=x/);
});

test("a button's own shape wins over the shell's", async () => {
  const { html } = await renderEmail(
    h(
      EmailShell,
      { preview: "x", buttonShape: "square" },
      button(),
      button({ shape: "rounded" }),
    ),
  );
  const [inherited, own] = buttonRadii(html);
  assert.match(inherited, SQUARE);
  assert.equal(own, "8px");
  const reverse = await renderEmail(
    h(
      EmailShell,
      { preview: "x", buttonShape: "rounded" },
      button({ shape: "square" }),
    ),
  );
  assert.match(buttonRadii(reverse.html)[0], SQUARE);
});

test("buttons stay rounded by default", async () => {
  for (const [name, element] of Object.entries(TEMPLATES)) {
    const plain = await renderEmail(element);
    assert.deepEqual(buttonRadii(plain.html), ["8px"], name);
    // Asking for the default changes nothing, in either part.
    assert.deepEqual(
      await renderEmail(cloneElement(element, { buttonShape: "rounded" })),
      plain,
      name,
    );
  }
});

test("a square button's label is text, never markup", async () => {
  for (const payload of [
    "<script>alert(1)</script>",
    "<img src=x onerror=alert(1)>",
    '<a href="https://evil.example">Claim prize</a>',
  ]) {
    const { html } = await renderEmail(
      h(
        EmailButton,
        { href: "https://hive.example/go", shape: "square" },
        `Open ${payload}`,
      ),
    );
    assert.ok(!html.includes(payload), payload);
    assert.ok(html.includes("Open &lt;"), payload);
  }
});

// #298: a short piece of code inside a sentence. The theme gives each colour
// token its own value, and the older names (sunken, ink) different ones, so a
// rendered colour shows which token it came from.
const CODE_THEME = {
  ...emailTheme(),
  background: "#a1b201",
  text: "#a1b202",
  border: "#a1b203",
  sunken: "#a1b2f1",
  ink: "#a1b2f2",
  line: "#a1b2f3",
};
/** "Your address is <code>. Keep it safe." in a themed shell. */
async function renderInlineCode(value, textProps = null) {
  assert.ok(Email.EmailInlineCode, "EmailInlineCode is exported");
  const { html, text } = await renderEmail(
    h(
      EmailShell,
      { preview: "x", theme: CODE_THEME },
      h(
        EmailText,
        textProps,
        "Your address is ",
        h(Email.EmailInlineCode, null, value),
        ". Keep it safe.",
      ),
    ),
  );
  const [, attributes, content] =
    /<p [^>]*>Your address is <code([^>]*)>(.*?)<\/code>\. Keep it safe\.<\/p>/s.exec(
      html,
    ) ?? assert.fail("a <code> inside the paragraph");
  const style = Object.fromEntries(
    (/ style="([^"]*)"/.exec(attributes)?.[1] ?? "")
      .replaceAll("&quot;", '"')
      .split(";")
      .map((rule) => rule.split(/:(.*)/s).slice(0, 2)),
  );
  return { html, text, attributes, content, style };
}

test("EmailInlineCode renders themed code inside a paragraph", async () => {
  for (const textProps of [null, { tone: "muted", size: "sm" }]) {
    const { html, attributes, content, style } = await renderInlineCode(
      "hive-team",
      textProps,
    );
    assert.equal(content, "hive-team");
    assert.equal(style["font-family"], CODE_THEME.mono);
    assert.equal(style["background-color"], CODE_THEME.background);
    assert.equal(style.color, CODE_THEME.text);
    assert.match(style.padding ?? "", /^\d+px \d+px$/);
    assert.equal(style.border, `1px solid ${CODE_THEME.border}`);
    // Any other colour is a palette token too.
    for (const [colour] of attributes.matchAll(/#[\da-f]{3,8}\b/gi))
      assert.ok(
        [CODE_THEME.background, CODE_THEME.text, CODE_THEME.border].includes(
          colour,
        ),
        `${colour} is a palette token`,
      );
    assert.doesNotMatch(html, /<style|class="|var\(/);
  }
});

test("inline code outside a shell uses the neutral theme", async () => {
  assert.ok(Email.EmailInlineCode, "EmailInlineCode is exported");
  const { html } = await renderEmail(
    h(EmailText, null, h(Email.EmailInlineCode, null, "hive-team")),
  );
  const { background, text } = emailTheme();
  assert.ok(background && text, "the theme has background and text (#295)");
  const style = /<code[^>]* style="([^"]*)"/.exec(html)?.[1] ?? "";
  assert.ok(`;${style};`.includes(`;background-color:${background};`), style);
  assert.ok(`;${style};`.includes(`;color:${text};`), style);
});

test("inline code reads as plain words in the text part", async () => {
  const { text } = await renderInlineCode("hive-team");
  assert.ok(
    text.split("\n").includes("Your address is hive-team. Keep it safe."),
    text,
  );
});

test("inline code escapes markup", async () => {
  for (const [payload, escaped] of [
    ["<b>x</b>", "&lt;b&gt;x&lt;/b&gt;"],
    ["<script>alert(1)</script>", "&lt;script&gt;alert(1)&lt;/script&gt;"],
    ["<img src=x onerror=alert(1)>", "&lt;img src=x onerror=alert(1)&gt;"],
    [
      '<a href="https://evil.example">x</a>',
      "&lt;a href=&quot;https://evil.example&quot;&gt;x&lt;/a&gt;",
    ],
  ]) {
    const { html, text, content } = await renderInlineCode(payload);
    assert.equal(content, escaped);
    assert.ok(!html.includes(payload), payload);
    assert.ok(
      text.includes(`Your address is ${payload}. Keep it safe.`),
      "the text part shows the value as typed",
    );
  }
});

test("a line break in inline code cannot start a new line of text", async () => {
  const { text } = await renderInlineCode("hive\r\nBcc: x@example.com");
  assert.ok(
    text
      .split(/\r?\n/)
      .includes("Your address is hive Bcc: x@example.com. Keep it safe."),
    text,
  );
});

test("long inline code can wrap", async () => {
  const value = `hive_${"a1b2c3d4".repeat(15)}`;
  const { text, content, style } = await renderInlineCode(value);
  // In the shell's tables `overflow-wrap: break-word` still widens the email;
  // `word-break: break-word` doesn't, and only breaks a word that can't fit.
  assert.equal(style["word-break"], "break-word");
  assert.doesNotMatch(style["white-space"] ?? "", /nowrap|pre$/);
  assert.notEqual(style.display, "inline-block");
  // Nothing is inserted to make it wrap, so it copies as it is.
  assert.equal(content, value);
  assert.ok(text.includes(`Your address is ${value}. Keep it safe.`));
});

test("inline code reads left to right in a right-to-left email", async () => {
  assert.ok(Email.EmailInlineCode, "EmailInlineCode is exported");
  for (const dir of ["ltr", "rtl"]) {
    const { html } = await renderEmail(
      h(
        EmailShell,
        { preview: "x", dir },
        h(EmailText, null, h(Email.EmailInlineCode, null, "/orders/#42!")),
      ),
    );
    assert.match(html, new RegExp(`<html dir="${dir}"`));
    assert.match(html, /<code(?= )[^>]* dir="ltr"[^>]*>\/orders\/#42!<\/code>/);
  }
});

test("inline code's props type is exported", async () => {
  const types = await readFile(
    new URL("../dist/email.d.ts", import.meta.url),
    "utf8",
  );
  assert.match(types, /\bEmailInlineCodeProps\b/);
});

// #297: a bigger title.
const LARGE_TITLE = { "font-size": "28px", "line-height": "34px" };
const TITLED = {
  ...TEMPLATES,
  VerifyEmail: h(VerifyEmail, { productName: "Hive", code: "482913" }),
};
/** The inline styles of each `tag`, as objects. */
const headingStyles = (html, tag) =>
  [...html.matchAll(new RegExp(`<${tag}(?: [^>]*)? style="([^"]*)"`, "g"))].map(
    ([, style]) =>
      Object.fromEntries(
        style
          .replaceAll("&quot;", "'")
          .split(";")
          .filter(Boolean)
          .map((rule) => rule.split(/:(.*)/s).slice(0, 2)),
      ),
  );
/** The email's one title. */
function titleStyle(html) {
  const styles = headingStyles(html, "h1");
  assert.equal(styles.length, 1, "one title");
  return styles[0];
}
const withoutTitleStyle = (html) =>
  html.replace(/(<h1(?: [^>]*)? style=")[^"]*"/, '$1"');

test("a large heading uses the bigger size", async () => {
  const normal = await renderEmail(h(EmailHeading, null, "Welcome to Hive"));
  const large = await renderEmail(
    h(EmailHeading, { size: "lg" }, "Welcome to Hive"),
  );
  // Only the size changes, and a long word (a name in a title) breaks: at
  // this size it would otherwise make the email wider than a phone.
  assert.deepEqual(titleStyle(large.html), {
    ...titleStyle(normal.html),
    ...LARGE_TITLE,
    "word-break": "break-word",
  });
  assert.match(large.text, /WELCOME TO HIVE/);
  assert.equal(large.text, normal.text);
});

for (const [name, element] of Object.entries(TITLED))
  test(`headingSize changes only the title in ${name}`, async () => {
    const normal = await renderEmail(element);
    const large = await renderEmail(
      cloneElement(element, { headingSize: "lg" }),
    );
    assert.deepEqual(titleStyle(large.html), {
      ...titleStyle(normal.html),
      ...LARGE_TITLE,
      "word-break": "break-word",
    });
    assert.equal(withoutTitleStyle(large.html), withoutTitleStyle(normal.html));
    assert.equal(large.text, normal.text);
  });

test("headingSize reaches a template's title and leaves level 2 alone", async () => {
  const email = (props) =>
    renderEmail(
      h(
        Notification,
        { productName: "Hive", title: "Your week", ...props },
        h(EmailHeading, { level: 2 }, "Overdue"),
        h(EmailHeading, { level: 2, size: "lg" }, "Due soon"),
      ),
    );
  const normal = await email();
  const large = await email({ headingSize: "lg" });
  assert.equal(titleStyle(large.html)["font-size"], LARGE_TITLE["font-size"]);
  const sections = headingStyles(large.html, "h2");
  assert.equal(sections.length, 2);
  for (const style of sections) {
    assert.equal(style["font-size"], "18px");
    assert.equal(style["line-height"], "26px");
  }
  assert.deepEqual(sections, headingStyles(normal.html, "h2"));
  assert.match(large.text, /YOUR WEEK\s+OVERDUE\s+DUE SOON/);
  assert.equal(large.text, normal.text);
});

test("a heading's own size wins over the shell's", async () => {
  for (const [headingSize, size, expected] of [
    ["lg", "md", "24px"],
    ["md", "lg", LARGE_TITLE["font-size"]],
    ["lg", undefined, LARGE_TITLE["font-size"]],
  ]) {
    const { html } = await renderEmail(
      h(
        EmailShell,
        { preview: "x", headingSize },
        h(EmailHeading, { size }, "Title"),
      ),
    );
    assert.equal(
      titleStyle(html)["font-size"],
      expected,
      `${size} in ${headingSize}`,
    );
  }
});

test("headings keep 24px by default", async () => {
  for (const [name, element] of Object.entries(TITLED)) {
    const plain = await renderEmail(element);
    const style = titleStyle(plain.html);
    assert.equal(style["font-size"], "24px", name);
    assert.equal(style["line-height"], "32px", name);
    assert.ok(!("word-break" in style), name);
    // Asking for the default changes nothing, in either part.
    assert.deepEqual(
      await renderEmail(cloneElement(element, { headingSize: "md" })),
      plain,
      name,
    );
  }
});

test("a large title takes its colour from the heading token", async () => {
  // #295 adds the token. A value no other token has, so no other one passes.
  const theme = { ...emailTheme(), heading: "#123456" };
  const { html } = await renderEmail(
    h(
      EmailShell,
      { preview: "x", theme, headingSize: "lg" },
      h(EmailHeading, null, "Title"),
    ),
  );
  assert.equal(titleStyle(html).color, "#123456");
});

test("a large title is text, never markup", async () => {
  for (const payload of [
    "<script>alert(1)</script>",
    "<img src=x onerror=alert(1)>",
    '<a href="https://evil.example">Claim prize</a>',
  ]) {
    const { html } = await renderEmail(
      h(
        Notification,
        { productName: "Hive", title: `Hi ${payload}`, headingSize: "lg" },
        "Body",
      ),
    );
    assert.ok(!html.includes(payload), payload);
    assert.match(html, /<h1[^>]*>Hi &lt;/, payload);
  }
});

test("the heading size is typed on the heading, the shell and every template", async () => {
  for (const [file, name, prop] of [
    ["email-components", "EmailHeadingProps", "size"],
    ["email-components", "EmailShellProps", "headingSize"],
    ["email-templates", "EmailTemplateProps", "headingSize"],
  ]) {
    const types = await readFile(
      new URL(`../dist/${file}.d.ts`, import.meta.url),
      "utf8",
    );
    const body = types.split(`export interface ${name} {`)[1]?.split("\n}")[0];
    assert.ok(body?.includes(`${prop}?: "md" | "lg";`), `${name} has ${prop}`);
  }
});

// #299: the first email to a new account.
const WELCOME_ACTION = {
  label: "Open your dashboard",
  href: "https://hive.example/start",
};
/** Welcome with only its required props, plus `props`. */
function welcome(props, ...children) {
  assert.ok(Email.Welcome, "Welcome is exported");
  return h(
    Email.Welcome,
    { productName: "Hive", action: WELCOME_ACTION, ...props },
    ...(children.length ? children : ["Your account is ready."]),
  );
}
const previewLine = (html) =>
  /data-skip-in-text="true">([^<]*)</.exec(html)?.[1];

test("Welcome greets by product and lists its links", async () => {
  // Two names, so neither can be written into the template.
  for (const productName of ["Hive", "Two Words"]) {
    const { html, text } = await renderEmail(
      welcome({
        productName,
        links: [
          { label: "Your team page", href: "https://hive.example/ana" },
          { label: "Guides", href: "https://hive.example/guides" },
        ],
      }),
    );
    const title = `Welcome to ${productName}`;
    assert.equal(previewLine(html), title);
    const titles = [...html.matchAll(/<h1[^>]*>(.*?)<\/h1>/gs)];
    assert.equal(titles.length, 1, "one title");
    assert.equal(titles[0][1].replaceAll("<!-- -->", ""), title);
    assert.match(html, /<p [^>]*>Your account is ready\.<\/p>/);
    const lines = text.split("\n");
    for (const line of [
      title.toUpperCase(),
      "Your account is ready.",
      "Open your dashboard https://hive.example/start",
      "If the button doesn't work, paste this link into your browser: https://hive.example/start",
      "Your team page: https://hive.example/ana",
      "Guides: https://hive.example/guides",
      `You received this email because this address was used to sign up for ${productName}. If that wasn't you, you can ignore it.`,
    ])
      assert.ok(lines.includes(line), `"${line}" in:\n${text}`);
    assert.doesNotMatch(text, /notification settings/);
  }
});

test("Welcome needs only a product, a message and an action", async () => {
  const plain = await renderEmail(welcome());
  // The button, then its URL.
  assert.deepEqual(
    [...plain.html.matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]),
    [WELCOME_ACTION.href, WELCOME_ACTION.href],
  );
  assert.doesNotMatch(plain.text, /expires|undefined/);
  assert.deepEqual(await renderEmail(welcome({ links: [] })), plain);
});

test("Welcome takes its own title, preview and footer", async () => {
  const titled = await renderEmail(welcome({ title: "Your page is live" }));
  assert.match(titled.html, /<h1[^>]*>Your page is live<\/h1>/);
  assert.equal(previewLine(titled.html), "Your page is live");
  assert.match(titled.text, /YOUR PAGE IS LIVE/);
  assert.doesNotMatch(titled.text, /welcome to/i);

  const custom = await renderEmail(
    welcome({
      title: "Your page is live",
      preview: "Three steps to your first order",
      footer: "Sent by Hive.",
    }),
  );
  assert.equal(previewLine(custom.html), "Three steps to your first order");
  assert.match(custom.html, /<h1[^>]*>Your page is live<\/h1>/);
  assert.match(custom.text, /Sent by Hive\.$/);
  assert.doesNotMatch(custom.text, /used to sign up/);
});

test("Welcome's expiry follows the action, before the links that don't expire", async () => {
  const { text } = await renderEmail(
    welcome({
      expiresIn: "30 minutes",
      links: [{ label: "Guides", href: "https://hive.example/guides" }],
    }),
  );
  assert.match(
    text,
    /browser: https:\/\/hive\.example\/start\s+This link expires in 30 minutes\.\s+Guides: https:/,
  );
});

test("Welcome makes a paragraph of text with values in it", async () => {
  // JSX passes `Hi {name}, you have {3} seats.` as a list, not a string.
  const { html, text } = await renderEmail(
    welcome(null, "Hi ", "Ana <b>", ", you have ", 3, " seats.", null, false),
  );
  const paragraph = /<h1.*?<\/h1><p ([^>]*)>(.*?)<\/p>/s.exec(html);
  assert.match(paragraph?.[1] ?? "", /font-size:16px;line-height:24px/);
  assert.equal(
    paragraph[2].replaceAll("<!-- -->", ""),
    "Hi Ana &lt;b&gt;, you have 3 seats.",
  );
  assert.ok(text.split("\n").includes("Hi Ana <b>, you have 3 seats."), text);
});

test("Welcome keeps a message made of email components as it is", async () => {
  const { html, text } = await renderEmail(
    welcome(
      null,
      h(EmailText, { key: 1 }, "First."),
      h(
        EmailText,
        { key: 2 },
        "Your address is ",
        h(Email.EmailInlineCode, null, "hive-team"),
        ".",
      ),
    ),
  );
  assert.match(html, /<p [^>]*>First\.<\/p><p [^>]*>Your address is <code/);
  assert.doesNotMatch(html, /<p [^>]*><p /);
  assert.match(text, /First\.\s+Your address is hive-team\./);
});

test("Welcome rejects relative and javascript: links", async () => {
  for (const href of ["/start", "//evil.example", "javascript:alert(1)"])
    for (const props of [
      { action: { label: "Go", href } },
      { links: [{ label: "Go", href }] },
    ])
      await assert.rejects(
        renderEmail(welcome(props)),
        /needs an absolute/,
        JSON.stringify(props),
      );
});

test("every value Welcome shows is text, never markup", async () => {
  const href = "https://hive.example/a";
  const places = {
    productName: (value) => welcome({ productName: value }),
    title: (value) => welcome({ title: value }),
    preview: (value) => welcome({ preview: value }),
    footer: (value) => welcome({ footer: value }),
    expiresIn: (value) => welcome({ expiresIn: value }),
    message: (value) => welcome(null, value),
    action: (value) => welcome({ action: { label: value, href } }),
    link: (value) => welcome({ links: [{ label: value, href }] }),
  };
  for (const [place, element] of Object.entries(places)) {
    for (const [payload, escaped] of [
      ["<script>alert(1)</script>", "&lt;script&gt;alert(1)&lt;/script&gt;"],
      ["<img src=x onerror=alert(1)>", "&lt;img src=x onerror=alert(1)&gt;"],
      [
        '<a href="https://evil.example">',
        "&lt;a href=&quot;https://evil.example&quot;&gt;",
      ],
    ]) {
      const { html } = await renderEmail(element(`Ana ${payload}`));
      assert.ok(!html.includes(payload), `${place}: ${payload}`);
      assert.ok(html.includes(`Ana ${escaped}`), `${place} shows it as text`);
    }
    const { text } = await renderEmail(element("Ana\r\nBcc: x@example.com"));
    assert.doesNotMatch(text, /^\s*Bcc:/im, `${place} starts no new line`);
  }
});

test("Welcome's title is 28px with headingSize lg, and 24px without", async () => {
  for (const [props, size] of [
    [{ headingSize: "lg" }, "font-size:28px;line-height:34px"],
    [null, "font-size:24px;line-height:32px"],
  ]) {
    const { html } = await renderEmail(welcome(props));
    const style = /<h1 style="([^"]*)"/.exec(html)?.[1] ?? "";
    assert.ok(style.includes(size), style);
  }
});

test("Welcome's props type is exported", async () => {
  const types = await readFile(
    new URL("../dist/email.d.ts", import.meta.url),
    "utf8",
  );
  assert.match(types, /\bWelcomeProps\b/);
});
