// With motion off, by the `motion` prop or the viewer's own setting, a board
// with an active card shows no aura, whatever makes the effects redraw.
import assert from "node:assert/strict";
import test from "node:test";
import { act } from "react";
import { assertNear, mountBoard } from "./support/kanban-board.mjs";

const active = { id: "A", title: "A", assignee: { name: "Ana", active: true } };
const before = { Ready: [active, "B"], Done: [] };
const after = { Ready: [active], Done: ["B"] };

/** Lets a test resize the board, which the shared layout model can't do. */
function watchResizes() {
  const callbacks = new Set();
  globalThis.ResizeObserver = class {
    constructor(callback) {
      this.callback = callback;
    }
    observe() {
      callbacks.add(this.callback);
    }
    unobserve() {}
    disconnect() {
      callbacks.delete(this.callback);
    }
  };
  return () => {
    assert.ok(callbacks.size > 0, "the board watches its size");
    act(() => callbacks.forEach((callback) => callback([])));
  };
}

/** Loads, scrolls, updates and resizes; returns the auras seen at each step. */
async function auras(board, props, resize) {
  const seen = {};
  const look = (step) => {
    board.advance(16);
    seen[step] = board.drawn("under").length;
  };
  await board.render(before, props);
  board.scrollBoard(120);
  look("scrolled after loading");
  await board.render(after, props);
  board.scrollBoard(60);
  look("scrolled after an update");
  resize();
  board.scrollBoard(90);
  look("scrolled after a resize");
  return seen;
}
const every = (count) => ({
  "scrolled after loading": count,
  "scrolled after an update": count,
  "scrolled after a resize": count,
});

test("a moving board shows the active card's aura at every step", async (t) => {
  const board = mountBoard(t);
  assert.deepEqual(
    await auras(board, { fx: "subtle" }, watchResizes()),
    every(1),
  );
  assertNear(board.drawn("under")[0], board.centre("A"), "the aura");
});

test('motion="static" never shows an aura, including on scroll', async (t) => {
  const board = mountBoard(t);
  const props = { fx: "subtle", motion: "static" };
  assert.deepEqual(await auras(board, props, watchResizes()), every(0));
});

test("a viewer who prefers reduced motion never sees an aura", async (t) => {
  const board = mountBoard(t);
  window.matchMedia = () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
  });
  assert.deepEqual(
    await auras(board, { fx: "subtle" }, watchResizes()),
    every(0),
  );
});

test("the aura goes when motion is turned off and returns when it is on", async (t) => {
  const board = mountBoard(t);
  await board.render(before, { fx: "subtle" });
  board.advance(16);
  assert.equal(board.drawn("under").length, 1, "shown with motion on");
  await board.render(before, { fx: "subtle", motion: "static" });
  board.scrollBoard(120);
  board.advance(16);
  assert.equal(board.drawn("under").length, 0, "gone with motion off");
  await board.render(before, { fx: "subtle", motion: "auto" });
  board.advance(16);
  assert.equal(board.drawn("under").length, 1, "back with motion on");
  assertNear(board.drawn("under")[0], board.centre("A"), "the aura");
});
