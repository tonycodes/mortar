// Effects that measure cards while one is still gliding. Three.js loads on its
// own time and a board can resize at any moment, so either can land mid-glide.
import assert from "node:assert/strict";
import test from "node:test";
import { assertNear, mountBoard } from "./support/kanban-board.mjs";

const active = { id: "A", title: "A", assignee: { name: "Ana", active: true } };

test("effects that load part-way through a glide put the aura where the card lands", async (t) => {
  const board = mountBoard(t);
  // Like the Three.js backend, an aura stays where the last sync measured it.
  let aura = null;
  const backend = {
    spawnRibbon: () => null,
    spawnRipple: () => null,
    syncActiveAuras: () => (aura = board.centre("A")),
    hasActiveAuras: () => aura !== null,
    dispose() {},
  };
  let load;
  const loading = new Promise((resolve) => (load = () => resolve(backend)));
  const props = { flip: true, fx: "subtle", fxLoader: () => loading };
  await board.render({ Ready: [active], Done: [] }, props);
  const start = board.centre("A");
  await board.render({ Ready: [], Done: [active] }, props);
  board.advance(96);
  load();
  await new Promise((resolve) => setImmediate(resolve));

  assert.ok(aura, "the effects loaded");
  assert.ok(
    aura.x > start.x && aura.x < start.x + 319,
    "and measured the card while it was gliding",
  );
  board.advance(1000);
  const end = { x: start.x + 320, y: start.y };
  assertNear(board.centre("A"), end, "the card arrives");
  assertNear(aura, end, "the aura");
});
