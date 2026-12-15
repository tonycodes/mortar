// Workbench: a grouped list with the picked item's detail beside it.
// Server-rendered structure and accessibility contract. Picking, focus, the
// sticky list and the narrow layout are covered in
// tests/browser/workbench.spec.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { h, html, UI } from "./support/render.mjs";

const groups = [
  {
    label: "Returns",
    description: "Harbour Street",
    items: [
      {
        id: "a",
        title: "Desk",
        description: "Order 1204",
        trailing: h("i", null, "Late"),
      },
      { id: "b", title: "Lamp", href: "/lamp" },
    ],
  },
  { label: "Deliveries", items: [{ id: "c", title: "Sofa" }] },
];
const bench = (props) =>
  html(UI.Workbench, { label: "Requests", groups, ...props });
const rows = (markup) =>
  [...markup.matchAll(/<(a|button)[^>]*class="m-workbench-row"[^>]*>/g)].map(
    (match) => match[0],
  );

test("the root carries the marker, id and className", () => {
  const root = bench({ id: "queue", className: "mt-6" }).match(/^<[^>]+>/)[0];
  assert.match(root, / data-m-component="Workbench"/);
  assert.match(root, / id="queue"/);
  assert.match(root, / class="m-workbench mt-6"/);
});

test("the list is a labelled nav with one named list per group", () => {
  const markup = bench();
  assert.match(markup, /<nav [^>]*aria-label="Requests"/);
  const lists = [...markup.matchAll(/<ul [^>]*aria-labelledby="([^"]+)"/g)];
  assert.equal(lists.length, 2);
  const names = lists.map(([, ids]) =>
    ids
      .split(" ")
      .map((id) => markup.split(` id="${id}"`)[1].match(/>([^<]*)</)[1])
      .join(" "),
  );
  assert.deepEqual(names, ["Returns Harbour Street", "Deliveries"]);
});

test("rows are buttons, or links when they have an href", () => {
  const [desk, lamp, sofa] = rows(bench());
  assert.match(desk, /^<button type="button"/);
  assert.match(lamp, /^<a [^>]*href="\/lamp"/);
  assert.match(sofa, /^<button/);
  const markup = bench();
  assert.match(markup, /Order 1204/);
  assert.match(markup, /<i>Late<\/i>/);
});

test("only the current row has aria-current: true on a button, page on a link", () => {
  assert.doesNotMatch(bench(), /aria-current/);
  const picked = bench({ current: "a" });
  assert.equal(picked.match(/aria-current/g).length, 1);
  assert.match(rows(picked)[0], /aria-current="true"/);
  const linked = bench({ current: "b" });
  assert.equal(linked.match(/aria-current/g).length, 1);
  assert.match(rows(linked)[1], /aria-current="page"/);
});

test("the detail is a section named by its title, with its slots in order", () => {
  const markup = bench({
    current: "a",
    title: "Desk detail",
    trailing: h("i", null, "Badge"),
    actions: h("button", null, "Approve"),
    children: h("p", null, "Scratched"),
  });
  const id = markup.match(/<section [^>]*aria-labelledby="([^"]+)"/)[1];
  assert.match(markup, new RegExp(`<h2 id="${id}"[^>]*>Desk detail</h2>`));
  const detail = markup.slice(markup.indexOf("<section"));
  const order = ["Back to list", "Desk detail", "Badge", "Approve", "Scratch"];
  const at = order.map((text) => detail.indexOf(text));
  assert.ok(at.every((index) => index >= 0));
  assert.deepEqual(
    at,
    [...at].sort((a, b) => a - b),
  );
});

test("without a title there is no detail and no way back to the list", () => {
  const markup = bench({ children: "Ignored" });
  assert.doesNotMatch(markup, /<section|data-detail|Back to list|Ignored/);
});

test("headingLevel sets the group labels and the title; backLabel the button", () => {
  const markup = bench({
    title: "Desk",
    headingLevel: 3,
    backLabel: "All requests",
  });
  assert.equal(markup.match(/<h3 /g).length, 3);
  assert.doesNotMatch(markup, /<h2|Back to list/);
  assert.match(markup, /All requests/);
});

test("two workbenches on a page never share an id", () => {
  const props = { label: "Requests", groups, title: "Desk" };
  const markup = html(
    "div",
    null,
    h(UI.Workbench, { key: 1, ...props }),
    h(UI.Workbench, { key: 2, ...props }),
  );
  const ids = [...markup.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length);
});
