// #178: toasts time out on their own and the visible stack is capped. Runs in
// happy-dom with a mocked clock, so time passes only through tick(). happy-dom
// has no pointer, focus modality or layout, so those three are simulated.
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { Window } from "happy-dom";
import { act, createElement as h, useState } from "react";
import { createRoot } from "react-dom/client";

// The DOM must exist before Headless UI (via dist) is evaluated.
const win = new Window({ url: "http://localhost/" });
for (const name of [
  "document",
  "Element",
  "HTMLElement",
  "SVGElement",
  "Node",
  "MutationObserver",
])
  globalThis[name] = name === "document" ? win.document : win[name];
globalThis.window = win;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const { Toaster } = await import("./support/render.mjs");

let hovering = false;
let keyboard = false;
const { matches } = win.Element.prototype;
win.Element.prototype.matches = function (selector) {
  if (selector === ":hover") return hovering;
  if (selector === ":focus-visible")
    return keyboard && this === document.activeElement;
  return matches.call(this, selector);
};
win.Element.prototype.getClientRects = () => [{}];

let host, root, app, dismissed, removes;

function App() {
  const [items, setItems] = useState([]);
  app = {
    add: (...added) => act(() => setItems((list) => [...list, ...added])),
    set: (next) => act(() => setItems(next)),
    remove: (id) =>
      act(() => setItems((list) => list.filter((t) => t.id !== id))),
  };
  return h(
    "div",
    null,
    h("button", { id: "outside" }, "Outside"),
    h(Toaster, {
      items,
      onDismiss: (id) => {
        dismissed.push(id);
        if (removes) setItems((list) => list.filter((t) => t.id !== id));
      },
    }),
  );
}

const tick = (ms) => act(() => mock.timers.tick(ms));
const region = () => host.querySelector(".m-toaster");
// Toasts on screen, without one that is still easing out.
const titles = () =>
  [...region().querySelectorAll("li:not([data-closed]) .m-button")].map((b) =>
    b.textContent.replace("Dismiss ", ""),
  );
const dismissButton = (title) =>
  [...region().querySelectorAll("button")].find(
    (b) => b.textContent === `Dismiss ${title}`,
  );
// Not assert.equal: on failure it would print the whole DOM.
const assertFocused = (el) =>
  assert.ok(el && document.activeElement === el, "element should have focus");
const focus = (el, visible) => {
  keyboard = visible;
  act(() => el.focus());
  assertFocused(el);
};
const hover = (on) => {
  hovering = on;
  act(() =>
    region().dispatchEvent(
      new win.PointerEvent(on ? "pointerover" : "pointerout", {
        bubbles: true,
        relatedTarget: document.body,
      }),
    ),
  );
};
const eight = Array.from({ length: 8 }, (_, i) => ({
  id: `t${i + 1}`,
  title: `Toast ${i + 1}`,
  duration: Infinity,
}));
const named = (...numbers) => numbers.map((n) => `Toast ${n}`);

describe("toast timeouts and stack cap", () => {
  beforeEach(() => {
    mock.timers.enable({ apis: ["setTimeout", "Date"] });
    hovering = keyboard = false;
    dismissed = [];
    removes = true;
    host = document.body.appendChild(document.createElement("div"));
    root = createRoot(host);
    act(() => root.render(h(App)));
  });
  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    mock.timers.reset();
  });

  it("dismisses a toast after 5 seconds", () => {
    app.add({ id: "a", title: "Saved" });
    tick(4900);
    assert.deepEqual(titles(), ["Saved"]);
    assert.deepEqual(dismissed, []);
    tick(200);
    assert.deepEqual(titles(), []);
    assert.deepEqual(dismissed, ["a"]);
  });

  it("keeps a danger toast until dismissed, unless it has a duration", () => {
    app.add(
      { id: "error", title: "Printer unavailable", tone: "danger" },
      { id: "timed", title: "Try again", tone: "danger", duration: 2000 },
      { id: "kept", title: "Conflict", tone: "danger", duration: Infinity },
    );
    tick(1900);
    assert.equal(titles().length, 3);
    tick(200);
    tick(60_000);
    assert.deepEqual(titles(), ["Printer unavailable", "Conflict"]);
    assert.deepEqual(dismissed, ["timed"]);
  });

  it("lets a duration override the default, and Infinity keep the toast", () => {
    app.add(
      { id: "short", title: "Short", duration: 1000 },
      { id: "default", title: "Default" },
      { id: "long", title: "Long", duration: 10_000 },
      { id: "sticky", title: "Sticky", duration: Infinity },
    );
    tick(1100);
    assert.deepEqual(dismissed, ["short"]);
    tick(4000);
    assert.deepEqual(dismissed, ["short", "default"]);
    tick(5000);
    assert.deepEqual(dismissed, ["short", "default", "long"]);
    tick(60_000);
    assert.deepEqual(titles(), ["Sticky"]);
  });

  it("pauses the stack on hover, then resumes with the time left", () => {
    app.add({ id: "a", title: "First" }, { id: "b", title: "Second" });
    tick(3000);
    hover(true);
    tick(60_000);
    assert.equal(titles().length, 2);
    hover(false);
    tick(1900);
    assert.equal(titles().length, 2);
    tick(200);
    assert.deepEqual(dismissed, ["a", "b"]);
  });

  it("pauses while a toast has keyboard focus", () => {
    app.add({ id: "a", title: "Saved" });
    tick(3000);
    focus(dismissButton("Saved"), true);
    tick(60_000);
    assert.deepEqual(titles(), ["Saved"]);
    focus(host.querySelector("#outside"), true);
    tick(1900);
    assert.deepEqual(titles(), ["Saved"]);
    tick(200);
    assert.deepEqual(titles(), []);
  });

  it("does not pause for focus left by a mouse click", () => {
    app.add(
      { id: "a", title: "First" },
      { id: "b", title: "Second" },
      { id: "c", title: "Third", duration: 5050 },
    );
    focus(dismissButton("First"), false);
    act(() => dismissButton("First").click());
    assertFocused(dismissButton("Second"));
    // React renders between the two timeouts, as they are not in one tick.
    tick(5000);
    tick(100);
    assert.deepEqual(dismissed, ["a", "b", "c"]);
    // A timeout moves focus on too, never to the page body.
    assertFocused(region());
  });

  it("resumes when the app removes the focused toast", () => {
    app.add({ id: "a", title: "First" }, { id: "b", title: "Second" });
    focus(dismissButton("First"), true);
    app.remove("a");
    assert.deepEqual(titles(), ["Second"]);
    tick(5100);
    assert.deepEqual(dismissed, ["b"]);
  });

  it("keeps the countdown on a re-render and restarts it for a new duration", () => {
    app.set([{ id: "a", title: "Saved" }]);
    tick(3000);
    app.set([{ id: "a", title: "Saved again" }]);
    assert.deepEqual(titles(), ["Saved again"]);
    tick(2100);
    assert.deepEqual(titles(), []);
    app.set([{ id: "b", title: "Uploading", duration: Infinity }]);
    tick(60_000);
    assert.deepEqual(titles(), ["Uploading"]);
    app.set([{ id: "b", title: "Uploaded", duration: 2000 }]);
    tick(1900);
    assert.deepEqual(titles(), ["Uploaded"]);
    tick(200);
    assert.deepEqual(titles(), []);
  });

  it("calls onDismiss once, even if the app keeps the toast", () => {
    removes = false;
    app.set([{ id: "a", title: "Kept" }]);
    tick(5100);
    assert.deepEqual(dismissed, ["a"]);
    app.set([{ id: "a", title: "Kept still" }]);
    tick(60_000);
    assert.deepEqual(titles(), ["Kept still"]);
    assert.deepEqual(dismissed, ["a"]);
  });

  it("never reports a toast the app removed with its own timer", () => {
    app.add({ id: "app", title: "App timer" }, { id: "kit", title: "Kit" });
    tick(3000);
    app.remove("app");
    tick(60_000);
    // GitDocs' onDismiss clears every toast when the id is no longer queued.
    assert.deepEqual(dismissed, ["kit"]);
  });

  it("shows the five newest toasts and keeps the rest queued", () => {
    app.add(...eight);
    const status = region().querySelector("[role=status]");
    assert.deepEqual(titles(), named(4, 5, 6, 7, 8));
    // Held back, not dismissed: each is still announced, and shows again later.
    assert.match(status.textContent, /Toast 1\..*Toast 8/);
    assert.deepEqual(dismissed, []);
    const announced = status.textContent;
    app.remove("t8");
    assert.deepEqual(titles(), named(3, 4, 5, 6, 7));
    assert.equal(
      region().querySelector("[role=status]").textContent,
      announced,
    );
  });

  it("keeps counting down a toast held back by the cap", () => {
    app.add({ id: "old", title: "Old toast" });
    tick(1000);
    app.add(...eight.slice(0, 5));
    assert.deepEqual(titles(), named(1, 2, 3, 4, 5));
    tick(3900);
    assert.deepEqual(dismissed, []);
    tick(200);
    assert.deepEqual(dismissed, ["old"]);
    app.remove("t5");
    assert.deepEqual(titles(), named(1, 2, 3, 4));
  });

  it("never pushes out the toast that holds focus", () => {
    app.add(eight[0]);
    focus(dismissButton("Toast 1"), true);
    app.add(...eight.slice(1));
    assert.deepEqual(titles(), named(1, 5, 6, 7, 8));
    assertFocused(dismissButton("Toast 1"));
  });

  it("eases out a toast that times out, like a dismissed one", () => {
    globalThis.CSSTransition = class {
      playState = "running";
    };
    win.Element.prototype.getAnimations = () => [new CSSTransition()];
    try {
      app.add({ id: "a", title: "Saved" });
      tick(5100);
      const leaving = region().querySelector("li");
      assert.ok(leaving.hasAttribute("data-closed"));
      assert.ok(leaving.hasAttribute("inert"));
      act(() =>
        leaving.dispatchEvent(
          new win.Event("transitionend", { bubbles: true }),
        ),
      );
      assert.equal(region().querySelectorAll("li").length, 0);
    } finally {
      delete globalThis.CSSTransition;
      delete win.Element.prototype.getAnimations;
    }
  });
});
