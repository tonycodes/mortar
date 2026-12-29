import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, test } from "node:test";
import { Window } from "happy-dom";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import {
  createKanbanFxController,
  diffBoardMoves,
  snapshotBoard,
} from "../dist/kanban-fx.js";

function makeSpyBackend() {
  const ribbons = [];
  const ripples = [];
  let renders = 0;
  let disposedEffects = 0;
  let backendDisposed = false;

  function makeEffect(duration = 0.5) {
    let age = 0;
    let isDisposed = false;
    return {
      step(dt) {
        age += dt;
        return age >= duration;
      },
      dispose() {
        if (!isDisposed) {
          isDisposed = true;
          disposedEffects++;
        }
      },
    };
  }

  return {
    ribbons,
    ripples,
    get renders() {
      return renders;
    },
    get disposedEffects() {
      return disposedEffects;
    },
    get backendDisposed() {
      return backendDisposed;
    },
    spawnRibbon(spec) {
      ribbons.push(spec);
      return makeEffect(0.5);
    },
    spawnRipple(spec) {
      ripples.push(spec);
      return makeEffect(0.4);
    },
    render() {
      renders++;
    },
    dispose() {
      backendDisposed = true;
    },
  };
}

const initialCols = [
  { id: "ready", items: [{ id: "PAC-1" }, { id: "PAC-2" }] },
  { id: "progress", items: [{ id: "PAC-3" }] },
  { id: "blocked", tone: "danger", items: [] },
  { id: "done", tone: "success", collapsed: false, items: [] },
];

const rects = {
  before: {
    "item:PAC-1": { x: 100, y: 120 },
    "item:PAC-2": { x: 100, y: 240 },
    "item:PAC-3": { x: 380, y: 120 },
  },
  after: {
    "item:PAC-1": { x: 380, y: 120 },
    "item:PAC-2": { x: 660, y: 120 },
    "item:PAC-3": { x: 940, y: 120 },
    "col:done": { x: 940, y: 40 },
  },
};
const measure = (phase, key) => rects[phase]?.[key] ?? null;

test("diffBoardMoves detects swarm bursts, tones and collapsed targets", () => {
  const prev = snapshotBoard(initialCols);
  const next = snapshotBoard([
    { id: "ready", items: [] },
    { id: "progress", items: [{ id: "PAC-1" }] },
    { id: "blocked", tone: "danger", items: [{ id: "PAC-2" }] },
    { id: "done", tone: "success", collapsed: true, items: [{ id: "PAC-3" }] },
  ]);

  const moves = diffBoardMoves(prev, next);
  assert.deepEqual(
    moves.map((m) => [m.itemId, m.toCol, m.tone, m.toCollapsed]),
    [
      ["PAC-1", "progress", "accent", false],
      ["PAC-2", "blocked", "danger", false],
      ["PAC-3", "done", "success", true],
    ],
  );
});

test("controller degrades to fallback when backend is null (SSR / happy-dom)", () => {
  const ctrl = createKanbanFxController({ backend: null });
  assert.equal(ctrl.mode(), "fallback");
  ctrl.commit(initialCols, measure);
  const res = ctrl.commit(
    [
      { id: "ready", items: [{ id: "PAC-2" }] },
      { id: "progress", items: [{ id: "PAC-1" }, { id: "PAC-3" }] },
      { id: "blocked", items: [] },
      { id: "done", items: [] },
    ],
    measure,
  );
  assert.equal(res.moves.length, 1);
  assert.equal(res.emitted, 0);
  assert.equal(res.mode, "fallback");
});

test("prefers-reduced-motion and motion='static' suppress all GPU emissions", () => {
  const spy = makeSpyBackend();
  const ctrl = createKanbanFxController({ backend: spy, reducedMotion: true });
  assert.equal(ctrl.mode(), "static");
  ctrl.commit(initialCols, measure);
  ctrl.commit(
    [
      { id: "ready", items: [] },
      {
        id: "progress",
        items: [{ id: "PAC-1" }, { id: "PAC-2" }, { id: "PAC-3" }],
      },
      { id: "blocked", items: [] },
      { id: "done", items: [] },
    ],
    measure,
  );
  assert.equal(spy.ribbons.length, 0);
  assert.equal(spy.ripples.length, 0);
});

test("emits staggered ribbons, targets collapsed column header and disposes GPU resources", () => {
  const spy = makeSpyBackend();
  const ctrl = createKanbanFxController({ backend: spy, preset: "subtle" });
  ctrl.commit(initialCols, measure);

  const res = ctrl.commit(
    [
      { id: "ready", items: [] },
      { id: "progress", items: [{ id: "PAC-1" }] },
      { id: "blocked", tone: "danger", items: [{ id: "PAC-2" }] },
      {
        id: "done",
        tone: "success",
        collapsed: true,
        items: [{ id: "PAC-3" }],
      },
    ],
    measure,
  );

  assert.equal(res.emitted, 3);
  assert.deepEqual(
    spy.ribbons.map((r) => r.arcLiftOffset),
    [0, 26, 52],
  );
  assert.deepEqual(spy.ribbons[2].to, { x: 940, y: 40 });
  assert.equal(spy.ribbons[1].tone, "danger");
  assert.equal(spy.ribbons[2].tone, "success");

  ctrl.tick(0.25);
  assert.equal(ctrl.activeCount(), 3);
  assert.equal(spy.disposedEffects, 0);

  ctrl.tick(0.3);
  assert.equal(ctrl.activeCount(), 0);
  assert.equal(spy.disposedEffects, 3);
  assert.equal(spy.renders, 2);

  ctrl.dispose();
  assert.equal(spy.backendDisposed, true);
});

test("minimal preset emits double-ring alert ripple for blocked items and zero ribbons", () => {
  const spy = makeSpyBackend();
  const ctrl = createKanbanFxController({ backend: spy, preset: "minimal" });
  ctrl.commit(initialCols, measure);
  ctrl.commit(
    [
      { id: "ready", items: [{ id: "PAC-1" }] },
      { id: "progress", items: [{ id: "PAC-3" }] },
      { id: "blocked", tone: "danger", items: [{ id: "PAC-2" }] },
      { id: "done", items: [] },
    ],
    measure,
  );
  assert.equal(spy.ribbons.length, 0);
  assert.equal(spy.ripples.length, 1);
  assert.equal(spy.ripples[0].tone, "danger");
  assert.equal(spy.ripples[0].doubleRing, true);
});

describe("Kanban happy-dom mount & move without WebGL", () => {
  let win;
  let host;
  let root;
  let Kanban;

  beforeEach(async () => {
    win = new Window({ url: "http://localhost/" });
    globalThis.window = win;
    globalThis.document = win.document;
    globalThis.Element = win.Element;
    globalThis.HTMLElement = win.HTMLElement;
    globalThis.Node = win.Node;
    globalThis.MutationObserver = win.MutationObserver;
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    globalThis.getComputedStyle = win.getComputedStyle.bind(win);
    globalThis.requestAnimationFrame = (cb) =>
      setTimeout(() => cb(Date.now()), 0);
    globalThis.cancelAnimationFrame = (id) => clearTimeout(id);
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    ({ Kanban } = await import("../dist/index.js"));
    host = win.document.createElement("div");
    win.document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    if (root) {
      act(() => root.unmount());
      root = undefined;
    }
    host?.remove();
    win?.close();
  });

  it("mounts, renders assignee avatar/provider/model, and moves items cleanly with null WebGL", () => {
    const item = {
      id: "pac-142",
      title: "Token bridge",
      assignee: {
        name: "Coder 1",
        provider: "Anthropic",
        model: "Claude Sonnet 4.6",
        active: true,
      },
    };
    act(() => {
      root.render(
        createElement(Kanban, {
          label: "Board",
          columns: [
            { id: "ready", title: "Ready", items: [item] },
            { id: "done", title: "Done", tone: "success", items: [] },
          ],
        }),
      );
    });
    assert.ok(host.querySelector('[data-m-component="Avatar"]'));
    assert.ok(host.querySelector('[data-kanban-item="pac-142"]'));

    act(() => {
      root.render(
        createElement(Kanban, {
          label: "Board",
          columns: [
            { id: "ready", title: "Ready", items: [] },
            { id: "done", title: "Done", tone: "success", items: [item] },
          ],
        }),
      );
    });
    const doneCol = host.querySelector('[data-kanban-column="done"]');
    assert.ok(doneCol?.querySelector('[data-kanban-item="pac-142"]'));
  });
});
