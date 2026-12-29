// axe-core on the Kanban board. The dot that marks an active assignee is
// decorative markup, which axe skips, so a Mortar rule adds the check that the
// card says so in words too.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { Window } from "happy-dom";
import { h, html, UI } from "./support/render.mjs";

const RULE = "mortar-active-dot-text";
let win;
let axe;

before(async () => {
  win = new Window({ url: "http://localhost/" });
  globalThis.window = win;
  globalThis.document = win.document;
  for (const name of ["Node", "Element", "HTMLElement", "NodeList"])
    globalThis[name] = win[name];
  axe = (await import("axe-core")).default;
  axe.configure({
    checks: [
      {
        id: "active-dot-has-text",
        evaluate(dot) {
          const spoken = (node) => {
            if (node.nodeType === 3) return node.nodeValue;
            if (node.nodeType !== 1 || node.hidden) return "";
            if (node.getAttribute("aria-hidden") === "true") return "";
            const label = node.getAttribute("aria-label") ?? "";
            return `${label} ${[...node.childNodes].map(spoken).join(" ")}`;
          };
          return /\b(active|online|working)\b/i.test(spoken(dot.closest("li")));
        },
        metadata: { impact: "serious", messages: { pass: "", fail: "" } },
      },
    ],
    rules: [
      {
        id: RULE,
        selector: '.m-kanban li .m-avatar-status[data-status="online"]',
        excludeHidden: false,
        any: ["active-dot-has-text"],
        metadata: {
          description: "An active assignee's dot has a text equivalent",
          help: "Say that the assignee is active in text, not only with a dot",
        },
      },
    ],
  });
});
after(() => win.close());

/** The ids of the rules `markup` breaks. Colour contrast needs a browser. */
async function violations(markup) {
  win.document.documentElement.lang = "en";
  win.document.title = "Deliveries";
  win.document.body.innerHTML = `<main><h1>Deliveries</h1>${markup}</main>`;
  const { violations: found, passes } = await axe.run(win.document, {
    rules: { "color-contrast": { enabled: false } },
  });
  assert.ok(passes.length > 5, "axe examined the board");
  return found.map((item) => item.id);
}

const noop = () => {};
const board = (item = {}) =>
  html(UI.Kanban, {
    label: "Deliveries",
    headingLevel: 2,
    columns: [
      {
        id: "ready",
        title: "Ready",
        description: "Waiting for an owner",
        onToggleCollapsed: noop,
        items: [
          {
            id: "a",
            title: "Token bridge",
            eyebrow: "PAC-1",
            badges: [{ label: "Gates 2/3", tone: "info" }],
            actions: h("button", { type: "button" }, "Claim"),
            onSelect: noop,
            ...item,
          },
          { id: "b", title: "Fix export", href: "#b" },
        ],
      },
      {
        id: "done",
        title: "Done",
        collapsed: true,
        onToggleCollapsed: noop,
        items: [{ id: "c", title: "Shipped" }],
      },
      { id: "blocked", title: "Blocked", items: [] },
    ],
  });

test("axe finds nothing wrong with a full board", async () => {
  assert.deepEqual(await violations(board()), []);
});

test("axe finds nothing wrong with an active assignee, dot included", async () => {
  const markup = board({
    assignee: { name: "Ana", provider: "Acme", model: "One", active: true },
  });
  assert.match(
    markup,
    /class="m-avatar-status" data-status="online"/,
    "the active assignee has a dot",
  );
  assert.deepEqual(await violations(markup), []);
});

test("an active dot with no words for it is a violation", async () => {
  const card = (name) =>
    `<section class="m-kanban" aria-label="Deliveries"><ul><li>${html(
      UI.Avatar,
      { name: "Ana", status: "online", decorative: true },
    )}<span>${name}</span></li></ul></section>`;
  assert.deepEqual(await violations(card("Ana")), [RULE]);
  assert.deepEqual(await violations(card("Ana (active)")), []);
});
