// Kanban's glide (`flip`) and WebGL effects (`fx`), as a viewer sees them.
// Each check covers a defect found in review of #386. See
// tests/support/kanban-board.mjs for the layout model.
import assert from "node:assert/strict";
import test from "node:test";
import { assertNear, BOARD, mountBoard } from "./support/kanban-board.mjs";

const active = (title) => ({
  id: title,
  title,
  assignee: { name: "Ana", active: true },
});

/** Fails unless moving a card really glides, so "no glide" can't pass alone. */
async function assertGlides(board, title, columns, props) {
  const from = board.at(title);
  await board.render(columns, props);
  assertNear(board.at(title), from, "a moved card starts from its old place");
  board.advance(400);
  assert.notDeepEqual(board.at(title), from, "then glides to its new place");
}

test("scrolling the page or the board doesn't make cards glide", async (t) => {
  const board = mountBoard(t);
  const props = { flip: true };
  await board.render({ Ready: ["A", "B"], Done: [] }, props);
  board.scrollPage(250);
  board.scrollBoard(140);
  const before = [board.at("A"), board.at("B")];
  await board.render({ Ready: ["A", "B"], Done: [] }, props);
  assert.deepEqual([board.at("A"), board.at("B")], before);
  await assertGlides(board, "A", { Ready: ["B"], Done: ["A"] }, props);
});

test("a card hidden in a collapsed column has no position to glide from", async (t) => {
  const board = mountBoard(t);
  const props = { flip: true };
  await board.render({ Ready: ["A"], "Done*": ["B", "C"] }, props);
  await board.render({ Ready: ["A"], Done: ["B", "C"] }, props);
  const shown = board.at("B");
  board.advance(400);
  assert.deepEqual(
    shown,
    board.at("B"),
    "expanding a column shows it in place",
  );

  await board.render({ Ready: ["A"], "Done*": ["B", "C"] }, props);
  await board.render({ Ready: ["A", "B"], "Done*": ["C"] }, props);
  assert.notDeepEqual(
    board.at("B"),
    { left: 0, top: 0 },
    "a card leaving a collapsed column doesn't fly in from the corner",
  );
  board.advance(400);
  await assertGlides(board, "A", { Ready: ["B"], Next: ["A"] }, props);
});

test("rendering again part-way through a glide doesn't make the card jump", async (t) => {
  const board = mountBoard(t);
  const props = { flip: true };
  const moved = { Ready: [], Done: ["A"] };
  await board.render({ Ready: ["A"], Done: [] }, props);
  const start = board.at("A");
  await board.render(moved, props);
  board.advance(96);
  const midway = board.at("A");
  const end = { left: start.left + 320, top: start.top };
  assert.ok(
    midway.left > start.left && midway.left < end.left - 1,
    "the card is gliding",
  );
  await board.render(moved, props);
  assertNear(board.at("A"), midway, "the card stays where it was");
  board.advance(600);
  assertNear(board.at("A"), end, "and still arrives");
});

test("the first move after the board loads gets its effect", async (t) => {
  const board = mountBoard(t);
  const props = { fx: "subtle" };
  await board.render({ Ready: ["A"], Done: [] }, props);
  board.advance(32);
  assert.equal(board.drawn("over").length, 0, "nothing is drawn before a move");
  await board.render({ Ready: [], Done: ["A"] }, props);
  board.advance(16);
  assert.equal(board.drawn("over").length, 1, "the move is drawn");
});

test("effects line up with cards on a board scrolled sideways", async (t) => {
  const board = mountBoard(t);
  const props = { fx: "minimal" };
  await board.render({ Ready: [active("A")], Next: ["B"], Done: [] }, props);
  board.scrollBoard(150);
  await board.render({ Ready: [active("A")], Next: [], Done: ["B"] }, props);
  board.advance(16);
  assert.equal(board.drawn("over").length, 1, "the arrival is drawn");
  assertNear(board.drawn("over")[0], board.centre("B"), "the arrival ripple");
  assert.equal(board.drawn("under").length, 1, "the active card has an aura");
  assertNear(board.drawn("under")[0], board.centre("A"), "the aura");

  board.scrollBoard(230);
  board.advance(16);
  assertNear(board.drawn("over")[0], board.centre("B"), "the ripple, scrolled");
  assertNear(board.drawn("under")[0], board.centre("A"), "the aura, scrolled");
});

test("at a device pixel ratio of 2 the canvases stay the size of the board", async (t) => {
  const board = mountBoard(t, { dpr: 2 });
  await board.render({ Ready: [active("A")], Done: [] }, { fx: "subtle" });
  board.advance(16);
  assert.equal(board.canvases().length, 2);
  for (const canvas of board.canvases()) {
    assert.equal(canvas.width, BOARD.width * 2, "the buffer is high density");
    const { width, height } = canvas.getBoundingClientRect();
    assert.deepEqual(
      { width, height },
      { width: BOARD.width, height: BOARD.height },
      `${canvas.className} is laid out at the board's size`,
    );
  }
});

test("with the glide and effects both on, the aura ends up on its card", async (t) => {
  const board = mountBoard(t);
  const props = { flip: true, fx: "subtle" };
  await board.render({ Ready: [active("A")], Done: [] }, props);
  board.advance(16);
  assertNear(board.drawn("under")[0], board.centre("A"), "the aura at rest");
  const start = board.centre("A");
  await board.render({ Ready: [], Done: [active("A")] }, props);
  board.advance(1000);
  assertNear(
    board.centre("A"),
    { x: start.x + 320, y: start.y },
    "the card arrives",
  );
  assert.equal(board.drawn("under").length, 1);
  assertNear(board.drawn("under")[0], board.centre("A"), "the aura");
});

test("an idle board runs no animation frames", async (t) => {
  const board = mountBoard(t);
  const props = { flip: true, fx: "subtle" };
  await board.render({ Ready: ["A"], Done: [] }, props);
  const loaded = board.draws();
  board.advance(500);
  assert.deepEqual(board.frames(), { requested: 0, pending: 0 });
  assert.equal(board.draws(), loaded, "nothing is redrawn while idle");

  await board.render({ Ready: [], Done: ["A"] }, props);
  assert.equal(board.frames().pending, 1, "a move starts the loop");
  board.advance(3000);
  const settled = { frames: board.frames(), draws: board.draws() };
  assert.equal(settled.frames.pending, 0, "the loop stops after the move");
  board.advance(500);
  assert.deepEqual({ frames: board.frames(), draws: board.draws() }, settled);
});
