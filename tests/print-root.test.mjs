// PrintRoot: one region prints and the rest of the page stays hidden.
// Screen layout is ordinary flow; the print rules live in @media print.
import test from "node:test";
import assert from "node:assert/strict";
import { html, PrintRoot } from "./support/render.mjs";
import { readSource, section } from "./support/css.mjs";

const markup = (props, ...children) => html(PrintRoot, props, ...children);

test("PrintRoot is a flow container that names itself and keeps screen layout plain", () => {
  assert.equal(typeof PrintRoot, "function");
  const rendered = markup({ className: "receipt" }, "Guest receipt");
  assert.match(
    rendered,
    /^<div data-m-component="PrintRoot" class="m-print-root receipt"(?: [^>]*)?>Guest receipt<\/div>$/,
  );
  assert.match(rendered, /data-print="true"/);
  assert.doesNotMatch(rendered, /style=|position:|visibility:/);
});

test("an inactive PrintRoot stays on screen and is left out of the print", () => {
  const rendered = markup({ active: false }, "Kitchen copy");
  assert.match(rendered, /data-m-component="PrintRoot"/);
  assert.match(rendered, />Kitchen copy</);
  assert.doesNotMatch(rendered, /data-print/);
});

test("pageSize writes a safe @page size and drops anything that is not a page size", () => {
  for (const pageSize of [
    "A4",
    "80mm",
    "A4 portrait",
    "80mm 200mm",
    "Letter",
  ]) {
    const rendered = markup({ pageSize }, "Receipt");
    assert.match(rendered, new RegExp(`data-page-size="${pageSize}"`));
    assert.match(
      rendered,
      new RegExp(
        `<style data-m-print-page="">@page \\{ size: ${pageSize}; \\}</style>`,
      ),
    );
  }
  for (const pageSize of [
    "A4; color: red",
    "80mm !important",
    "expression(alert(1))",
    "",
    "A4\nbody{}",
    "80",
  ]) {
    const rendered = markup({ pageSize }, "Receipt");
    assert.doesNotMatch(rendered, /data-page-size|<style|@page/);
  }
  assert.doesNotMatch(markup({}, "Receipt"), /data-page-size|<style|@page/);
  // An inactive root does not contribute a page size.
  assert.doesNotMatch(
    markup({ active: false, pageSize: "A4" }, "Receipt"),
    /data-page-size|<style|@page/,
  );
});

test("print CSS is scoped to an active root and screen rules do not hide or reposition it", async () => {
  const css = section(await readSource("src/foundation.css"), "PrintRoot");
  assert.ok(css, "PrintRoot section");
  const screen = css.split("@media print")[0];
  assert.match(screen, /\.m-print-root\s*\{[^}]*display:\s*block/);
  assert.doesNotMatch(screen, /visibility\s*:|position\s*:|background\s*:/);
  const print = css.slice(css.indexOf("@media print"));
  assert.ok(
    print.startsWith("@media print"),
    "rules that hide the page are print-only",
  );
  // Hiding is gated on an active root, so a page with no PrintRoot still prints.
  assert.match(print, /:has\([^)]*\.m-print-root\[data-print="true"\]\)/);
  assert.match(print, /visibility:\s*hidden/);
  assert.match(print, /visibility:\s*visible/);
  assert.doesNotMatch(
    print,
    /(?:^|[{}])\s*(?:html|body)\s*\*\s*\{[^}]*visibility\s*:\s*hidden/,
  );
  // The sheet is the brand's light paper, or pure white when the brand
  // does not set one. Dark mode must not use the inverse paper fallback.
  const tokens = await readSource("src/tokens.css");
  assert.match(
    tokens,
    /--m-print-paper:\s*var\(--m-brand-l-paper,\s*#ffffff\)/,
  );
  assert.match(tokens, /--m-print-ink:\s*var\(--m-brand-l-ink,\s*#000000\)/);
  assert.match(print, /background:\s*var\(--m-print-paper\)/);
  assert.match(print, /color:\s*var\(--m-print-ink\)/);
  assert.match(print, /--m-paper:\s*var\(--m-print-paper\)/);
  assert.match(print, /--m-ink:\s*var\(--m-print-ink\)/);
  assert.doesNotMatch(print, /var\(--m-inv-paper\)/);
  // Tables and prose inside the root are not clipped to a scroll box.
  assert.match(print, /overflow:\s*visible/);
  assert.match(print, /\.m-prose\s*\{[^}]*max-width:\s*none/);
  assert.doesNotMatch(css, /!important/);
});
