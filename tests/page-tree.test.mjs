// #348: PageTree's markup. Editing is in tests/browser/page-tree.spec.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { html, PageTree } from "./support/render.mjs";

const items = [
  { id: "home", label: "Home", href: "/" },
  {
    id: "guides",
    label: "Guides",
    children: [
      {
        id: "install",
        label: "Install",
        href: "/install",
        children: [
          { id: "mac", label: "On a Mac", href: "/mac", current: true },
        ],
      },
      { id: "deploy", label: "Deploy", href: "/deploy" },
    ],
  },
  {
    id: "api",
    label: "API",
    href: "/api",
    children: [{ id: "auth", label: "Auth", href: "/auth" }],
  },
  { id: "empty", label: "Drafts" },
];
const tree = (props) => html(PageTree, { label: "Pages", items, ...props });

test("pages nest as lists in a named landmark, with the current page marked", () => {
  const markup = tree({ id: "tree" });
  assert.match(
    markup,
    /^<nav data-m-component="PageTree" id="tree" class="m-page-tree" aria-label="Pages"><ul><li>/,
  );
  assert.match(
    markup,
    /<a class="m-page-tree-title" href="\/mac"[^>]* aria-current="page"/,
  );
  assert.equal(markup.match(/aria-current/g).length, 1);
  assert.match(markup, /<ul id="[^"]+" aria-label="Install"><li>/);
});

test("the parents of the current page are open, and the rest closed", () => {
  const markup = tree();
  const state = (pattern) => markup.match(pattern)?.[1];
  // A group's title opens it; a page with pages has a button of its own.
  assert.equal(
    state(
      /<button type="button" class="m-page-tree-title" aria-expanded="(\w+)"[^>]*>(?:(?!<\/button>).)*Guides/,
    ),
    "true",
  );
  assert.equal(
    state(/aria-label="Install pages" aria-expanded="(\w+)"/),
    "true",
  );
  assert.equal(state(/aria-label="API pages" aria-expanded="(\w+)"/), "false");
  assert.match(markup, /<ul id="[^"]+" hidden="" aria-label="API">/);
  assert.match(
    tree({ defaultOpenItems: ["api"] }),
    /aria-label="API pages" aria-expanded="true"/,
  );
  // Controlled: exactly the ids it is given.
  const controlled = tree({ openItems: ["api"] });
  assert.match(controlled, /aria-label="API pages" aria-expanded="true"/);
  assert.match(controlled, /aria-label="Install pages" aria-expanded="false"/);
  // Nothing to open.
  assert.match(markup, /<span class="m-page-tree-title">/);
});

test("every aria-controls names a list in the tree, even for ids with spaces", () => {
  const markup = html(PageTree, {
    label: "Pages",
    items: [
      {
        id: "a b",
        label: "A",
        children: [{ id: "c", label: "C", href: "/c" }],
      },
      { id: "a", label: "B", children: [{ id: "d", label: "D", href: "/d" }] },
    ],
  });
  const controls = [...markup.matchAll(/aria-controls="([^"]+)"/g)];
  assert.equal(controls.length, 2);
  for (const [, id] of controls) {
    assert.doesNotMatch(id, /\s/);
    assert.equal(markup.split(` id="${id}"`).length, 2);
  }
});

test("without callbacks the tree is only for reading", () => {
  const markup = tree();
  assert.doesNotMatch(markup, /draggable="true"|Actions for|aria-keyshortcuts/);
  const editable = tree({ onMove() {}, onRename() {} });
  // Every row can be dragged and has its own named menu.
  assert.equal(editable.match(/draggable="true"/g).length, 8);
  for (const label of ["Home", "Guides", "Install", "On a Mac", "Drafts"])
    assert.ok(editable.includes(`aria-label="Actions for ${label}"`), label);
  assert.match(editable, /aria-keyshortcuts="F2 Alt\+ArrowUp /);
});
