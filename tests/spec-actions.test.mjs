// Actions in agent-written specs: malformed ones never reach React, and a
// control appears only when it can do something.
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { Window } from "happy-dom";

const boot = new Window({ url: "http://localhost/" });
Object.assign(globalThis, { window: boot, document: boot.document });
const { act, createElement } = await import("react");
const { createRoot } = await import("react-dom/client");
const { SurfaceRenderer } = await import("../dist/spec.js");

const claim = { name: "ticket.claim", payload: { id: "pac-1" } };

describe("spec actions", () => {
  let host;
  let root;
  let sent;
  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    sent = [];
  });
  afterEach(() => {
    act(() => root.unmount());
    host.remove();
  });

  const send = (action) => sent.push(action);
  /** Renders one node; a render error fails the test as an assertion. */
  function render(type, props, onAction, state = {}) {
    const spec = {
      surfaceId: "s",
      root: "n",
      nodes: { n: { type, props } },
    };
    assert.doesNotThrow(() =>
      act(() =>
        root.render(createElement(SurfaceRenderer, { spec, state, onAction })),
      ),
    );
  }
  const buttons = () => [...host.querySelectorAll("button")];
  const labels = () => buttons().map((button) => button.textContent);
  const board = (actions) => ({
    label: "Board",
    columns: [
      { id: "r", title: "Ready", items: [{ id: "a", title: "Card", actions }] },
    ],
  });

  const malformed = [
    { label: "No action" },
    { label: "Unnamed", action: { payload: {} } },
    { label: "Null action", action: null },
    { action: claim },
    { label: " ", action: claim },
    { label: { text: "Object" }, action: claim },
    {},
    null,
  ];

  it("Kanban keeps valid actions and drops malformed ones", () => {
    render(
      "Kanban",
      board([...malformed, { label: "Claim", action: claim }]),
      send,
    );
    assert.deepEqual(labels(), ["Claim"]);
    act(() => buttons()[0].click());
    assert.deepEqual(sent, [claim]);
  });

  it("Kanban shows no action area when every action is malformed", () => {
    for (const actions of [malformed, { label: "No action" }]) {
      render("Kanban", board(actions), send);
      assert.match(host.textContent, /Card/);
      assert.deepEqual(labels(), []);
      assert.equal(host.querySelector(".m-kanban-actions"), null);
    }
  });

  it("Kanban keeps React nodes beside actions, with or without onAction", () => {
    const link = createElement("a", { key: "l", href: "#a" }, "Open");
    const actions = [link, { label: "Bad" }, { label: "Claim", action: claim }];
    const state = { board: board(actions).columns };
    const props = { label: "Board", columns: { $ref: "/board" } };
    render("Kanban", props, send, state);
    assert.equal(host.querySelector("a")?.textContent, "Open");
    assert.deepEqual(labels(), ["Claim"]);
    render("Kanban", props, undefined, state);
    assert.equal(host.querySelector("a")?.textContent, "Open");
    assert.deepEqual(labels(), []);
  });

  it("EmptyState turns its action into a working button", () => {
    const forms = [
      { action: { label: "Claim", action: claim } },
      { action: claim, actionLabel: "Claim" },
    ];
    for (const props of forms) {
      sent = [];
      render("EmptyState", { title: "Nothing yet", ...props }, send);
      assert.deepEqual(labels(), ["Claim"]);
      act(() => buttons()[0].click());
      assert.deepEqual(sent, [claim]);
    }
    render("EmptyState", { title: "Nothing yet", action: claim }, send);
    assert.deepEqual(labels(), ["ticket.claim"], "unlabelled, it shows a name");
  });

  it("EmptyState without onAction, or with a malformed action, shows no button", () => {
    const cases = [
      [claim, undefined],
      [{ label: "Claim", action: claim }, undefined],
      [{ label: "Claim" }, send],
      [{ payload: {} }, send],
      [[{ label: "Claim" }], send],
    ];
    for (const [action, onAction] of cases) {
      render("EmptyState", { title: "Nothing yet", action }, onAction);
      assert.match(host.textContent, /^Nothing yet$/);
      assert.deepEqual(labels(), []);
    }
  });

  it("Button appears only when its action can run", () => {
    render("Button", { children: "Claim", action: claim }, send);
    assert.deepEqual(labels(), ["Claim"]);
    assert.equal(buttons()[0].hasAttribute("action"), false);
    act(() => buttons()[0].click());
    assert.deepEqual(sent, [claim]);

    render("Button", { children: "Claim", action: claim });
    assert.deepEqual(labels(), [], "without onAction");
    render("Button", { children: "Claim", action: { payload: {} } }, send);
    assert.deepEqual(labels(), [], "with a malformed action");
    render("Button", { children: "Claim", action: { $ref: "/later" } }, send);
    assert.deepEqual(labels(), [], "with an action that hasn't arrived");
    assert.equal(sent.length, 1);
  });
});
