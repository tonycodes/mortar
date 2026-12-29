// Kanban (#321): a board of labelled columns of item cards.
// Server-rendered structure and accessibility contract. Keyboard movement,
// layout, collapse toggling and visuals are covered in
// tests/browser/kanban.spec.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { h, html, UI } from "./support/render.mjs";

// Read from the namespace so each test fails on its own while Kanban is missing.
const { Kanban } = UI;

const noop = () => {};
const board = (props) => html(Kanban, { label: "Board", ...props });
const opening = (markup) => markup.match(/^<[^>]+>/)?.[0] ?? "";
const text = (markup) =>
  markup
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
/** The element with this id, from its opening tag to the end of the markup. */
const fromId = (markup, id) => {
  const at = markup.search(new RegExp(`<[a-z0-9]+ [^>]*id="${id}"`));
  return at === -1 ? null : markup.slice(at);
};

const ready = {
  id: "ready",
  title: "Ready to claim",
  items: [
    {
      id: "gd-61",
      title: "Add search to GitDocs",
      eyebrow: "GD-61 · GitDocs",
      description: "Index headings and code blocks",
      badges: [
        { label: "Gates 2/3", tone: "info" },
        { label: "Blocked · Business", tone: "danger" },
      ],
      meta: h("span", null, "Ana · moved 10:40"),
      actions: h("button", { type: "button" }, "Claim"),
      onSelect: noop,
    },
    { id: "gd-62", title: "Fix table export", href: "#gd-62" },
    { id: "gd-63", title: "Plain item" },
  ],
};

test("Kanban is exported and its root is a section named by label", () => {
  assert.equal(typeof Kanban, "function", "Kanban is a public export");
  const root = opening(board({ columns: [ready] }));
  assert.match(root, /^<section /);
  assert.match(root, / data-m-component="Kanban"/);
  assert.match(root, / class="m-kanban"/);
  assert.match(root, / aria-label="Board"/);
});

test("layout defaults to scroll, accepts stack, and className is added for layout", () => {
  assert.match(opening(board({ columns: [ready] })), / data-layout="scroll"/);
  const stacked = opening(
    board({ columns: [ready], layout: "stack", className: "mt-6" }),
  );
  assert.match(stacked, / data-layout="stack"/);
  assert.match(stacked, / class="m-kanban mt-6"/);
});

test("each column is a section labelled by its heading, h3 by default", () => {
  const markup = board({
    columns: [ready, { id: "done", title: "Done", items: [] }],
  });
  const columns = [
    ...markup.matchAll(/<section [^>]*class="m-kanban-column"[^>]*>/g),
  ];
  assert.equal(columns.length, 2);
  for (const [tag] of columns) {
    const id = tag.match(/aria-labelledby="([^"]+)"/)?.[1];
    assert.ok(id, `column labelled by its heading: ${tag}`);
    assert.match(markup, new RegExp(`<h3 [^>]*id="${id}"`));
  }
  assert.match(markup, /<h3 [^>]*>Ready to claim/);
  assert.doesNotMatch(markup, /<h[124-6][ >]/);
});

test("headingLevel sets the column heading level", () => {
  const markup = board({ columns: [ready], headingLevel: 2 });
  assert.match(markup, /<h2 [^>]*>Ready to claim/);
  assert.doesNotMatch(markup, /<h3[ >]/);
});

test("column heading ids are unique when two boards share a page", () => {
  const markup = html(
    "div",
    null,
    h(Kanban, { label: "One", columns: [ready] }),
    h(Kanban, { label: "Two", columns: [ready] }),
  );
  const ids = [...markup.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(ids.length >= 2);
  assert.equal(new Set(ids).size, ids.length, `duplicate ids: ${ids}`);
});

test("the count defaults to the number of items and can be set", () => {
  const counted = board({ columns: [ready] });
  assert.match(counted, /<span class="m-kanban-count">3<\/span>/);
  const set = board({ columns: [{ ...ready, count: 12 }] });
  assert.match(set, /<span class="m-kanban-count">12<\/span>/);
  const empty = board({ columns: [{ id: "b", title: "Blocked", items: [] }] });
  assert.match(empty, /<span class="m-kanban-count">0<\/span>/);
});

test("a column description is shown under its heading", () => {
  const markup = board({
    columns: [{ ...ready, description: "Unassigned work with gates met" }],
  });
  assert.match(markup, /Unassigned work with gates met/);
});

test("items are list items in one list per column", () => {
  const markup = board({
    columns: [
      ready,
      { id: "doing", title: "In progress", items: [ready.items[1]] },
    ],
  });
  assert.equal(markup.match(/<ul[ >]/g)?.length, 2);
  assert.equal(markup.match(/<li[ >]/g)?.length, 4);
});

test("onSelect makes the title a button, href a link, neither plain text", () => {
  const markup = board({ columns: [ready] });
  assert.match(
    markup,
    /<button type="button" class="m-kanban-title"[^>]*>Add search to GitDocs<\/button>/,
  );
  assert.match(markup, /<a [^>]*href="#gd-62"[^>]*>Fix table export<\/a>/);
  assert.doesNotMatch(markup, /<(a|button)[^>]*>Plain item</);
  assert.match(markup, />Plain item</);
});

test("href wins over onSelect: the title is a link and onSelect is ignored", async () => {
  let selected = 0;
  const markup = board({
    columns: [
      {
        id: "ready",
        title: "Ready",
        items: [
          {
            id: "both",
            title: "Both given",
            href: "#both",
            onSelect: () => selected++,
          },
        ],
      },
    ],
  });
  assert.match(markup, /<a [^>]*href="#both"[^>]*>Both given<\/a>/);
  assert.doesNotMatch(markup, /<button[^>]*>Both given</);
  const types = await readFile(
    new URL("../dist/kanban.d.ts", import.meta.url),
    "utf8",
  );
  // The types say so, where an app author reads them.
  assert.match(types, /onSelect[\s\S]*ignored[\s\S]*href|href[\s\S]*wins/i);
  assert.equal(selected, 0);
});

test("the title is the item's only button or link; actions sit beside it, never inside", () => {
  const markup = board({ columns: [ready] });
  const item = markup.slice(
    markup.indexOf("<li"),
    markup.indexOf("</li>") + "</li>".length,
  );
  // Exactly one title button plus the Claim action, and they are siblings.
  const title = item.match(
    /<button type="button" class="m-kanban-title"[^>]*>.*?<\/button>/,
  )?.[0];
  assert.ok(title, "title button");
  assert.doesNotMatch(title, /Claim|<button[\s\S]*<button/);
  assert.match(
    item,
    /<div class="m-kanban-actions"><button type="button">Claim<\/button><\/div>/,
  );
  assert.ok(item.indexOf("m-kanban-actions") > item.indexOf(title));
  // Badges, eyebrow, description and meta are outside the title control too.
  for (const part of [
    "GD-61 · GitDocs",
    "Index headings",
    "Gates 2/3",
    "Ana · moved",
  ])
    assert.doesNotMatch(title, new RegExp(part));
});

test("eyebrow, description, meta and badges render with text", () => {
  const markup = board({ columns: [ready] });
  assert.match(markup, /class="m-kanban-eyebrow"[^>]*>GD-61 · GitDocs</);
  assert.match(markup, /Index headings and code blocks/);
  assert.match(
    markup,
    /class="m-kanban-meta"[^>]*><span>Ana · moved 10:40<\/span>/,
  );
});

test("badges are Mortar Badges in status tones, always with their text", () => {
  const markup = board({ columns: [ready] });
  const badges = [
    ...markup.matchAll(
      /<span data-m-component="Badge" class="m-badge[^"]*"([^>]*)>([^<]*)<\/span>/g,
    ),
  ];
  assert.deepEqual(
    badges.map((m) => m[2]),
    ["Gates 2/3", "Blocked · Business"],
  );
  assert.match(badges[0][1], /data-tone="info"/);
  assert.match(badges[1][1], /data-tone="danger"/);
});

test("an empty column shows a quiet default or the given empty content", () => {
  const blocked = { id: "blocked", title: "Blocked", items: [] };
  const markup = board({ columns: [blocked] });
  assert.match(markup, /Nothing here/);
  assert.doesNotMatch(markup, /<li[ >]/);
  const own = board({
    columns: [{ ...blocked, empty: h("p", null, "No blockers today") }],
  });
  assert.match(own, /<p>No blockers today<\/p>/);
  assert.doesNotMatch(own, /Nothing here/);
  // A column with items never shows the empty content.
  assert.doesNotMatch(board({ columns: [ready] }), /Nothing here/);
});

test("without onToggleCollapsed a column has no Show or Collapse button", () => {
  const markup = board({ columns: [ready] });
  assert.doesNotMatch(markup, /aria-expanded|aria-controls/);
  assert.doesNotMatch(text(markup), /\b(Show|Collapse)\b/);
});

test("a collapsible column's button reports aria-expanded and controls its list", () => {
  const expanded = board({
    columns: [{ ...ready, collapsed: false, onToggleCollapsed: noop }],
  });
  const button = expanded.match(
    /<button [^>]*aria-expanded[^>]*>.*?<\/button>/,
  )?.[0];
  assert.ok(button, "toggle button");
  assert.match(button, /type="button"/);
  assert.match(button, /aria-expanded="true"/);
  // Visible "Collapse", named with the column so several buttons differ.
  assert.equal(text(button), "Collapse Ready to claim");
  const controls = button.match(/aria-controls="([^"]+)"/)?.[1];
  assert.ok(controls, "aria-controls");
  const target = fromId(expanded, controls);
  assert.ok(target, "aria-controls names an element in the board");
  // The spec: the button controls the column's list.
  assert.match(opening(target), /^<ul /);
  assert.doesNotMatch(opening(target), / hidden=""/);
  assert.match(target, /Add search to GitDocs/);
});

test("a collapsed column hides its items and shows the summary instead", () => {
  const done = {
    id: "done",
    title: "Done",
    collapsed: true,
    collapsedSummary: "3 delivered",
    onToggleCollapsed: noop,
    items: [
      { id: "d1", title: "Ship onboarding" },
      { id: "d2", title: "Ship billing" },
      { id: "d3", title: "Ship search" },
    ],
  };
  const markup = board({ columns: [done] });
  const button = markup.match(
    /<button [^>]*aria-expanded[^>]*>.*?<\/button>/,
  )?.[0];
  assert.match(button, /aria-expanded="false"/);
  assert.equal(text(button), "Show Done");
  const controls = button.match(/aria-controls="([^"]+)"/)?.[1];
  const target = fromId(markup, controls);
  assert.ok(target, "the controlled element stays in the markup");
  assert.match(opening(target), / hidden=""/);
  assert.match(markup, /3 delivered/);
  // The count still shows the number of items.
  assert.match(markup, /<span class="m-kanban-count">3<\/span>/);
});

test("collapsed is controlled: without onToggleCollapsed it still collapses, with no button", () => {
  const markup = board({
    columns: [{ ...ready, collapsed: true, collapsedSummary: "3 waiting" }],
  });
  assert.match(markup, /3 waiting/);
  assert.doesNotMatch(markup, /aria-expanded/);
  // The items are hidden (or not rendered), never shown beside the summary.
  const list = markup.match(/<ul[^>]*>/)?.[0];
  if (list) assert.match(list, / hidden=""/);
});

test("Kanban's props and item types are exported", async () => {
  const types = await readFile(
    new URL("../dist/index.d.ts", import.meta.url),
    "utf8",
  );
  for (const name of [
    "KanbanProps",
    "KanbanColumn",
    "KanbanItem",
    "KanbanAssignee",
    "KanbanFxPreset",
    "KanbanFxLoader",
    "KanbanFxBackend",
  ])
    assert.match(types, new RegExp(`\\b${name}\\b`), name);
});

test("assignee renders Mortar Avatar, name, provider, model, title tooltips and accessible active text", () => {
  const markup = board({
    columns: [
      {
        id: "doing",
        title: "In progress",
        tone: "info",
        active: true,
        items: [
          {
            id: "pac-1",
            title: "Build token bridge",
            assignee: {
              name: "Coder 1",
              provider: "Anthropic",
              model: "Claude Sonnet 4.6",
              active: true,
            },
          },
        ],
      },
    ],
  });
  assert.match(markup, /data-m-component="Avatar"/);
  assert.match(
    markup,
    /class="m-kanban-assignee-name" title="Coder 1">Coder 1<span class="m-sr-only"> \(active\)<\/span>/,
  );
  assert.match(
    markup,
    /class="m-kanban-assignee-model" title="Anthropic · Claude Sonnet 4\.6"/,
  );
  assert.match(markup, /class="m-kanban-assignee-provider">Anthropic</);
  assert.match(markup, /Claude Sonnet 4\.6/);
  assert.match(markup, /data-status="online"/);
  assert.match(markup, /data-active-agent="true"/);
  assert.match(markup, /class="m-kanban-column-dot" data-tone="info"/);
});

test("fx defaults to none (omitting data-fx and canvases) and opts in with aria-hidden canvases", () => {
  const def = board({ columns: [ready] });
  assert.doesNotMatch(opening(def), /data-fx=/);
  assert.doesNotMatch(def, /m-kanban-fx-under|m-kanban-fx-over/);

  const subtle = board({ columns: [ready], fx: "subtle" });
  assert.match(opening(subtle), /data-fx="subtle"/);
  assert.match(subtle, /class="m-kanban-fx-under" aria-hidden="true"/);
  assert.match(subtle, /class="m-kanban-fx-over" aria-hidden="true"/);
});
