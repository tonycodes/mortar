// Regression tests for the visual polish review: each pins one central fix
// for an inconsistency found by screenshotting every preview.
import test from "node:test";
import assert from "node:assert/strict";
import {
  declaration,
  readSource,
  section,
  selectorBody,
} from "./support/css.mjs";

const foundation = await readSource("src/foundation.css");
const application = await readSource("src/application.css");
const data = await readSource("src/data.css");
const docs = await readSource("src/docs.css");
const ecommerce = await readSource("src/ecommerce.css");
const marketing = await readSource("src/marketing.css");
const overlays = await readSource("src/overlays.css");

const rule = (css, selector) => {
  const body = selectorBody(css, selector);
  assert.ok(body, `missing rule ${selector}`);
  return body;
};

test("disabled choices read as unavailable, like disabled fields", () => {
  const choices = section(
    foundation,
    "Choices: Checkbox, RadioGroup and Switch",
  );
  assert.match(choices, /\.m-choice:has\(> input:disabled\)/);
  const body = rule(choices, ".m-choice:has(> input:disabled)");
  assert.equal(declaration(body, "color"), "var(--m-muted)");
  assert.equal(declaration(body, "cursor"), "not-allowed");
  // Above the (0,2,1) checkbox and switch rules that set a pointer.
  assert.equal(
    declaration(
      rule(choices, "[data-mortar] .m-choice > input:disabled"),
      "cursor",
    ),
    "not-allowed",
  );
  assert.equal(
    declaration(
      rule(foundation, ".m-select-control select:disabled"),
      "cursor",
    ),
    "not-allowed",
  );
});

test("Listbox and Combobox match the other fields on phones and when disabled", () => {
  const fields = section(foundation, "Fields: Input, TextArea and Select");
  const phones = fields.slice(fields.indexOf("@media (max-width: 560px)"));
  assert.match(phones, /\.m-field \.m-choice-control,/);
  assert.match(
    fields,
    /\.m-field\[data-disabled\]\s*:is\(\.m-choice-control > svg, \.m-combobox-toggle svg\) \{\s*color: var\(--m-muted\);/,
  );
  // The Combobox chevron centre sits at --m-pad + 8px, like Listbox's.
  assert.equal(
    declaration(rule(foundation, ".m-combobox-toggle"), "inset-inline-end"),
    "calc(var(--m-pad) - 6px)",
  );
});

test("a disabled ButtonGroup item takes the disabled Button fill", () => {
  assert.equal(
    declaration(
      rule(foundation, ".m-button-group > button:disabled"),
      "background",
    ),
    "var(--m-sunken)",
  );
});

test("a toast keeps its body readable and wraps its actions under it", () => {
  assert.equal(declaration(rule(overlays, ".m-toast"), "flex-wrap"), "wrap");
  assert.equal(
    declaration(rule(overlays, ".m-toast > div:nth-child(2)"), "flex"),
    "1 1 160px",
  );
});

test("CommentComposer errors use the tone colour, like every field error", () => {
  assert.equal(
    declaration(
      rule(application, ".m-composer-main > p:not(.m-error)"),
      "color",
    ),
    "var(--m-muted)",
  );
  assert.equal(
    declaration(rule(application, ".m-composer-main > p"), "color"),
    "",
  );
});

test("data tables: one edge around an error, header on the card fill", () => {
  const notice = rule(data, ".m-data-table > .m-notice");
  assert.equal(declaration(notice, "border"), "0");
  assert.equal(declaration(notice, "padding"), "32px");
  for (const selector of [
    ".m-data-table thead th",
    ".m-data-table thead th[data-pin]",
  ])
    assert.match(
      rule(data, selector),
      /var\(--m-card-fill, var\(--m-surface\)\)/,
      selector,
    );
});

test("MetricGroup labels share a row height when any metric has an icon", () => {
  assert.equal(
    declaration(
      rule(application, ".m-metrics:has(.m-metric-icon) dt"),
      "min-height",
    ),
    "28px",
  );
});

test("ProgressSteps bar labels keep a gap between neighbours", () => {
  assert.match(
    application,
    /li:not\(:first-child\)\s+\.m-progress-step-text\s*\{\s*padding-inline-start: 4px/,
  );
  assert.match(
    application,
    /li:not\(:last-child\)\s+\.m-progress-step-text\s*\{\s*padding-inline-end: 4px/,
  );
});

test("Release and Prose lists keep their markers", () => {
  assert.equal(declaration(rule(docs, ".m-release ul"), "list-style"), "disc");
  assert.match(docs, /\.m-prose ul:where[^{]*\{[^}]*list-style: disc/);
  assert.match(docs, /\.m-prose ol:where[^{]*\{[^}]*list-style: decimal/);
});

test("PageFeedback buttons are shaped like the secondary Button", () => {
  const body = rule(docs, ".m-page-feedback button");
  assert.equal(declaration(body, "border"), "1px solid var(--m-line-strong)");
  assert.equal(
    declaration(body, "border-radius"),
    "var(--m-radius-control, var(--m-radius))",
  );
  assert.equal(declaration(body, "font-weight"), "var(--m-weight-semibold)");
});

test("the OrderSummary hint link is underlined", () => {
  assert.equal(
    declaration(rule(ecommerce, ".m-order-hint a"), "text-decoration"),
    "underline",
  );
});

test("marketing sections use the 20px phone gutter", () => {
  for (const selector of [
    ".m-testimonial",
    ".m-logo-cloud",
    ".m-cta",
    ".m-not-found",
  ])
    assert.match(
      marketing,
      new RegExp(
        `@media \\(max-width: 560px\\) \\{\\s*\\${selector} \\{\\s*padding-inline: 20px;`,
      ),
      selector,
    );
  assert.equal(
    declaration(
      rule(marketing, ".m-newsletter .m-section-title"),
      "line-height",
    ),
    "var(--m-leading-heading)",
  );
  // The long-form comparison's empty corner cell keeps its natural width.
  assert.match(
    marketing,
    /\.m-comparison\[data-align="start"\] :is\(thead th, tbody td\) \{\s*min-width: 14em;/,
  );
});

test("DocsShell inset rail nav links keep icon and label aligned at start", () => {
  for (const selector of [
    ".m-docs-rail-nav nav a",
    ".m-docs-rail-nav .m-nav-group > summary",
  ]) {
    const body = rule(docs, selector);
    assert.equal(declaration(body, "display"), "flex", selector);
    assert.equal(declaration(body, "align-items"), "center", selector);
    assert.equal(declaration(body, "justify-content"), "", selector);
  }
});
