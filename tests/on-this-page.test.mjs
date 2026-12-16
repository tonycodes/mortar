// #347: the standalone "On this page" list and where it sits in the shells.
// Following the page as it scrolls is in tests/browser/on-this-page.spec.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import {
  h,
  html,
  DocsShell,
  OnThisPage,
  StackedShell,
} from "./support/render.mjs";

const items = [
  { id: "install", label: "Install" },
  { id: "configure", label: "Configure", level: 2 },
  { id: "tokens", label: "Tokens", level: 3 },
  { id: "deep", label: "Deep", level: 5 },
];

test("OnThisPage is a navigation landmark named by its heading", () => {
  const markup = html(OnThisPage, { items, id: "toc" });
  const id = markup.match(/aria-labelledby="([^"]+)"/)?.[1];
  assert.match(
    markup,
    /^<nav data-m-component="OnThisPage" id="toc" class="m-on-this-page"/,
  );
  assert.ok(markup.includes(`<h2 id="${id}">On this page</h2>`), markup);
  assert.match(markup, /<li><a href="#install">Install<\/a><\/li>/);
  // Nothing is in view until the page is measured in the browser.
  assert.doesNotMatch(markup, /aria-current/);
  const named = html(OnThisPage, { items, label: "Contents", headingLevel: 3 });
  assert.match(named, /<h3 id="[^"]+">Contents<\/h3>/);
});

test("deeper headings are indented from the shallowest one", () => {
  const markup = html(OnThisPage, { items });
  assert.match(markup, /<li><a href="#configure">/);
  assert.match(markup, /<li data-depth="1"><a href="#tokens">/);
  // Past two steps the indent stops.
  assert.match(markup, /<li data-depth="2"><a href="#deep">/);
  assert.doesNotMatch(
    html(OnThisPage, { items: [{ id: "a", label: "A", level: 3 }] }),
    /data-depth/,
  );
});

test("current marks one heading, and a footer follows the list", () => {
  const markup = html(OnThisPage, {
    items,
    current: "tokens",
    footer: h("a", { href: "/edit" }, "Edit this page"),
  });
  assert.equal(markup.match(/aria-current/g).length, 1);
  assert.match(markup, /<a href="#tokens" aria-current="location">/);
  assert.match(
    markup,
    /<\/ul><div class="m-on-this-page-footer"><a href="\/edit">/,
  );
});

test("a page without headings shows nothing", () => {
  assert.equal(html(OnThisPage, { items: [] }), "");
});

test("StackedShell and DocsShell take it beside the page", () => {
  const toc = h(OnThisPage, { items });
  const stacked = html(StackedShell, {
    brand: "B",
    navigation: [],
    header: "Title",
    aside: toc,
    children: "Body",
  });
  assert.match(
    stacked,
    /<main[^>]*><div class="m-stacked-header">Title<\/div><div class="m-stacked-columns"><div>Body<\/div><div class="m-stacked-aside"><nav data-m-component="OnThisPage"/,
  );
  const docs = html(DocsShell, {
    brand: "B",
    navigation: [],
    toc: [{ id: "old", label: "Old" }],
    aside: toc,
    children: "Body",
  });
  assert.match(
    docs,
    /<\/main><div class="m-docs-aside"><nav data-m-component="OnThisPage"/,
  );
  // One list: the slot takes the place of `toc`.
  assert.doesNotMatch(docs, /m-docs-toc|#old/);
  assert.doesNotMatch(
    html(StackedShell, { brand: "B", navigation: [], children: "Body" }),
    /m-stacked-columns|m-stacked-aside/,
  );
});
