import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { afterEach, beforeEach, describe, it, test } from "node:test";
import { Window } from "happy-dom";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import {
  createKanbanFxController,
  createThreeKanbanBackend,
  diffBoardMoves,
  snapshotBoard,
} from "../dist/kanban-fx.js";
import { loadThreeKanbanFx } from "../dist/kanban-fx-three.js";

function makeSpyBackend({ activeAuras = false } = {}) {
  const ribbons = [];
  const ripples = [];
  const scrolls = [];
  let renders = 0;
  let clears = 0;
  let syncAurasCalls = 0;
  let disposedEffects = 0;
  let backendDisposed = false;
  let auras = activeAuras;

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
    scrolls,
    setActiveAuras(v) {
      auras = v;
    },
    get renders() {
      return renders;
    },
    get clears() {
      return clears;
    },
    get syncAurasCalls() {
      return syncAurasCalls;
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
    syncActiveAuras() {
      syncAurasCalls++;
    },
    hasActiveAuras() {
      return auras;
    },
    setScroll(left, top) {
      scrolls.push({ left, top });
    },
    clear() {
      clears++;
    },
    render() {
      renders++;
    },
    dispose() {
      backendDisposed = true;
    },
  };
}

/** Realistic lightweight Three.js stub for testing `createThreeKanbanBackend`. */
function makeFakeThree() {
  const renderers = [];
  const geometries = [];
  const materials = [];

  class Color {
    constructor(r = 0, g = 0, b = 0) {
      this.r = r;
      this.g = g;
      this.b = b;
    }
    set(val) {
      if (typeof val === "string" && val.startsWith("#")) {
        this.hex = val;
        return this;
      }
      throw new Error("unsupported color");
    }
    setRGB(r, g, b) {
      this.r = r;
      this.g = g;
      this.b = b;
      return this;
    }
    clone() {
      const c = new Color(this.r, this.g, this.b);
      c.hex = this.hex;
      return c;
    }
  }

  class Vector3 {
    constructor(x = 0, y = 0, z = 0) {
      this.x = x;
      this.y = y;
      this.z = z;
    }
  }

  class QuadraticBezierCurve3 {
    constructor(v0, v1, v2) {
      this.v0 = v0;
      this.v1 = v1;
      this.v2 = v2;
    }
    getPoints(segments) {
      const pts = [];
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const u = 1 - t;
        pts.push(
          new Vector3(
            u * u * this.v0.x + 2 * u * t * this.v1.x + t * t * this.v2.x,
            u * u * this.v0.y + 2 * u * t * this.v1.y + t * t * this.v2.y,
            0,
          ),
        );
      }
      return pts;
    }
  }

  class Scene {
    constructor() {
      this.children = [];
    }
    add(obj) {
      this.children.push(obj);
    }
    remove(obj) {
      const idx = this.children.indexOf(obj);
      if (idx >= 0) this.children.splice(idx, 1);
    }
  }

  class OrthographicCamera {
    constructor(left, right, top, bottom) {
      this.left = left;
      this.right = right;
      this.top = top;
      this.bottom = bottom;
      this.projections = 0;
    }
    updateProjectionMatrix() {
      this.projections++;
    }
  }

  class BufferAttribute {
    constructor(array, itemSize) {
      this.array = array;
      this.itemSize = itemSize;
    }
  }

  class BufferGeometry {
    constructor() {
      this.attributes = {};
      this.index = null;
      this.disposed = false;
      geometries.push(this);
    }
    setAttribute(name, attr) {
      this.attributes[name] = attr;
    }
    setIndex(indices) {
      this.index = indices;
    }
    dispose() {
      this.disposed = true;
    }
  }

  class PlaneGeometry extends BufferGeometry {
    constructor(w, h) {
      super();
      this.width = w;
      this.height = h;
    }
  }

  class ShaderMaterial {
    constructor(opts) {
      this.uniforms = opts.uniforms;
      this.disposed = false;
      materials.push(this);
    }
    dispose() {
      this.disposed = true;
    }
  }

  class Mesh {
    constructor(geometry, material) {
      this.geometry = geometry;
      this.material = material;
      this.position = {
        x: 0,
        y: 0,
        z: 0,
        set(x, y, z) {
          this.x = x;
          this.y = y;
          this.z = z;
        },
      };
    }
  }

  class WebGLRenderer {
    constructor({ canvas }) {
      this.canvas = canvas;
      this.width = 0;
      this.height = 0;
      this.renders = 0;
      this.clears = 0;
      this.disposed = false;
      this.lastScene = null;
      this.lastCamera = null;
      renderers.push(this);
    }
    setPixelRatio(r) {
      this.dpr = r;
    }
    setSize(w, h) {
      this.width = w;
      this.height = h;
    }
    render(scene, camera) {
      this.renders++;
      this.lastScene = scene;
      this.lastCamera = camera;
    }
    clear() {
      this.clears++;
    }
    dispose() {
      this.disposed = true;
    }
  }

  return {
    THREE: {
      Color,
      Vector3,
      QuadraticBezierCurve3,
      Scene,
      OrthographicCamera,
      BufferAttribute,
      BufferGeometry,
      PlaneGeometry,
      ShaderMaterial,
      Mesh,
      WebGLRenderer,
      AdditiveBlending: 2,
      NormalBlending: 1,
      DoubleSide: 2,
    },
    renderers,
    geometries,
    materials,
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

test("@tonycodes-ui/mortar/kanban-fx uses a literal import('three') for Vite/Rollup bundling", async () => {
  const source = await readFile(
    new URL("../dist/kanban-fx-three.js", import.meta.url),
    "utf8",
  );
  assert.match(source, /import\(["']three["']\)/);
  assert.doesNotMatch(source, /import\(\s*specifier\s*\)/);
});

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
  assert.equal(ctrl.needsLoop(), false);
  ctrl.seed(initialCols);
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

test("motion='static' mid-effect disposes active effects, clears backend and stops loop", () => {
  const spy = makeSpyBackend();
  const ctrl = createKanbanFxController({ backend: spy, preset: "subtle" });
  ctrl.seed(initialCols);
  ctrl.commit(
    [
      { id: "ready", items: [{ id: "PAC-2" }] },
      { id: "progress", items: [{ id: "PAC-1" }, { id: "PAC-3" }] },
      { id: "blocked", items: [] },
      { id: "done", items: [] },
    ],
    measure,
  );
  assert.equal(ctrl.activeCount(), 1);
  assert.equal(ctrl.needsLoop(), true);

  ctrl.updateOptions({ motion: "static" });
  assert.equal(ctrl.mode(), "static");
  assert.equal(ctrl.activeCount(), 0);
  assert.equal(ctrl.needsLoop(), false);
  assert.equal(spy.disposedEffects, 1);
  assert.equal(spy.clears, 1);

  // Subsequent moves while static emit nothing
  ctrl.commit(initialCols, measure);
  assert.equal(spy.ribbons.length, 1);
});

test("setBackend swaps cleanly and disposes previous backend", () => {
  const spy1 = makeSpyBackend();
  const spy2 = makeSpyBackend();
  const ctrl = createKanbanFxController({ backend: spy1 });
  ctrl.setBackend(spy2);
  assert.equal(spy1.backendDisposed, true);
  assert.equal(spy2.backendDisposed, false);
  ctrl.dispose();
  assert.equal(spy2.backendDisposed, true);
});

test("emits staggered ribbons, targets collapsed column header, stops loop when idle, and disposes GPU resources", () => {
  const spy = makeSpyBackend();
  const ctrl = createKanbanFxController({ backend: spy, preset: "subtle" });
  ctrl.seed(initialCols);
  assert.equal(ctrl.needsLoop(), false);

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
  assert.equal(ctrl.needsLoop(), true);
  assert.deepEqual(
    spy.ribbons.map((r) => r.arcLiftOffset),
    [0, 26, 52],
  );
  assert.deepEqual(spy.ribbons[2].to, { x: 940, y: 40 });
  assert.equal(spy.ribbons[1].tone, "danger");
  assert.equal(spy.ribbons[2].tone, "success");

  ctrl.tick(0.25);
  assert.equal(ctrl.activeCount(), 3);
  assert.equal(ctrl.needsLoop(), true);
  assert.equal(spy.disposedEffects, 0);

  ctrl.tick(0.3);
  assert.equal(ctrl.activeCount(), 0);
  assert.equal(ctrl.needsLoop(), false);
  assert.equal(spy.disposedEffects, 3);
  assert.equal(spy.renders, 2);

  ctrl.dispose();
  assert.equal(spy.backendDisposed, true);
});

test("minimal preset emits double-ring alert ripple for blocked items and zero ribbons", () => {
  const spy = makeSpyBackend();
  const ctrl = createKanbanFxController({ backend: spy, preset: "minimal" });
  ctrl.seed(initialCols);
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

describe("Three.js backend and Kanban DOM integration (happy-dom)", () => {
  let win;
  let host;
  let root;
  let Kanban;
  let rafQueue;

  beforeEach(async () => {
    win = new Window({ url: "http://localhost/" });
    globalThis.window = win;
    globalThis.document = win.document;
    globalThis.Element = win.Element;
    globalThis.HTMLElement = win.HTMLElement;
    globalThis.Node = win.Node;
    globalThis.Event = win.Event;
    globalThis.MutationObserver = win.MutationObserver;
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    globalThis.getComputedStyle = win.getComputedStyle.bind(win);
    rafQueue = new Map();
    let nextRaf = 1;
    globalThis.requestAnimationFrame = (cb) => {
      const id = nextRaf++;
      rafQueue.set(id, cb);
      return id;
    };
    globalThis.cancelAnimationFrame = (id) => {
      rafQueue.delete(id);
    };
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

  it("loadThreeKanbanFx returns null cleanly when WebGL is unavailable", async () => {
    const under = win.document.createElement("canvas");
    const over = win.document.createElement("canvas");
    const stage = win.document.createElement("div");
    const res = await loadThreeKanbanFx(under, over, stage);
    assert.equal(res, null);
  });

  it("createThreeKanbanBackend opens under-context lazily, tracks scroll, animates ribbons/ripples and disposes all GPU objects", () => {
    const { THREE, renderers, geometries, materials } = makeFakeThree();
    const stage = win.document.createElement("div");
    const under = win.document.createElement("canvas");
    const over = win.document.createElement("canvas");
    Object.defineProperty(stage, "clientWidth", {
      value: 600,
      configurable: true,
    });
    Object.defineProperty(stage, "clientHeight", {
      value: 400,
      configurable: true,
    });
    stage.scrollLeft = 120;
    stage.scrollTop = 0;
    stage.getBoundingClientRect = () => ({
      left: 20,
      top: 30,
      width: 600,
      height: 400,
    });
    win.document.body.appendChild(stage);

    const backend = createThreeKanbanBackend(THREE, under, over, stage);
    assert.ok(backend);
    // No active cards yet -> only 1 WebGL context (overRenderer) is created!
    assert.equal(renderers.length, 1);
    assert.equal(backend.hasActiveAuras(), false);

    // Scroll updates frustum and canvas transform
    backend.setScroll(180, 10);
    assert.equal(over.style.transform, "translate3d(180px, 10px, 0)");
    assert.equal(renderers[0].lastCamera.left, 180);
    assert.equal(renderers[0].lastCamera.right, 780);
    assert.equal(renderers[0].lastCamera.top, -10);
    assert.equal(renderers[0].lastCamera.bottom, -410);

    // Add a hidden active card (ignored) and a visible active card (lazily creates underRenderer)
    const hiddenUl = win.document.createElement("ul");
    hiddenUl.className = "m-kanban-list";
    hiddenUl.hidden = true;
    const hiddenLi = win.document.createElement("li");
    hiddenLi.setAttribute("data-active-agent", "true");
    hiddenUl.appendChild(hiddenLi);

    const visibleLi = win.document.createElement("li");
    visibleLi.setAttribute("data-active-agent", "true");
    visibleLi.getBoundingClientRect = () => ({
      left: 100,
      top: 80,
      width: 200,
      height: 90,
    });
    stage.append(hiddenUl, visibleLi);

    backend.syncActiveAuras();
    assert.equal(
      renderers.length,
      2,
      "underRenderer created lazily for visible active card",
    );
    assert.equal(backend.hasActiveAuras(), true);

    // Spawn a danger ribbon and step through ribbon + double-ring landing ripple
    const ribbon = backend.spawnRibbon({
      itemId: "pac-1",
      from: { x: 100, y: 120 },
      to: { x: 420, y: 140 },
      tone: "danger",
      preset: "expressive",
      arcLiftOffset: 0,
    });
    assert.ok(ribbon);
    assert.equal(ribbon.step(0.25), false);
    backend.render(0.25);
    assert.equal(ribbon.step(0.3), false); // u >= 0.9 triggers landing double-ring ripple
    assert.equal(ribbon.step(0.25), false); // second ring still expanding
    assert.equal(ribbon.step(0.5), true); // both rings complete
    ribbon.dispose();

    // Clear and dispose release every geometry, material and renderer
    backend.clear();
    assert.equal(backend.hasActiveAuras(), false);
    backend.dispose();
    assert.ok(renderers.every((r) => r.disposed));
    assert.ok(geometries.every((g) => g.disposed));
    assert.ok(materials.every((m) => m.disposed));
  });

  it("first move emits WebGL FX immediately, toggling fx re-seeds, horizontal scroll syncs backend, and motion='static' clears mid-flight", async () => {
    const spy = makeSpyBackend();
    const loader = async () => spy;

    const item = { id: "pac-142", title: "Token bridge" };
    const cols1 = [
      { id: "ready", title: "Ready", items: [item] },
      { id: "blocked", title: "Blocked", tone: "danger", items: [] },
    ];
    const cols2 = [
      { id: "ready", title: "Ready", items: [] },
      { id: "blocked", title: "Blocked", tone: "danger", items: [item] },
    ];

    let boardScrollLeft = 0;
    const origGetRect = win.HTMLElement.prototype.getBoundingClientRect;
    win.HTMLElement.prototype.getBoundingClientRect = function () {
      if (this.classList?.contains("m-kanban")) {
        return { left: 0, top: 0, width: 500, height: 400 };
      }
      if (this.classList?.contains("m-kanban-header")) {
        const col = this.closest("[data-kanban-column]");
        const idx =
          col?.getAttribute("data-kanban-column") === "blocked" ? 1 : 0;
        return {
          left: idx * 320 - boardScrollLeft,
          top: 10,
          width: 280,
          height: 32,
        };
      }
      if (this.matches?.("li[data-kanban-item]")) {
        const colIdx = this.closest('[data-kanban-column="blocked"]') ? 1 : 0;
        return {
          left: colIdx * 320 + 12 - boardScrollLeft,
          top: 60,
          width: 256,
          height: 80,
        };
      }
      return origGetRect.call(this);
    };

    try {
      await act(async () => {
        root.render(
          createElement(Kanban, {
            label: "Board",
            columns: cols1,
            fx: "subtle",
            fxLoader: loader,
          }),
        );
        await Promise.resolve();
      });

      // Idle board should not spin rAF
      assert.equal(rafQueue.size, 0, "no rAF scheduled while idle");

      // Scroll horizontally before the first move
      const board = host.querySelector(".m-kanban");
      boardScrollLeft = 100;
      board.scrollLeft = 100;
      act(() => {
        board.dispatchEvent(new win.Event("scroll"));
      });
      assert.deepEqual(spy.scrolls.at(-1), { left: 100, top: 0 });

      // Very first move MUST emit a ribbon with scroll-corrected content coordinates!
      act(() => {
        root.render(
          createElement(Kanban, {
            label: "Board",
            columns: cols2,
            fx: "subtle",
            fxLoader: loader,
          }),
        );
      });
      assert.equal(spy.ribbons.length, 1, "first move emitted WebGL ribbon");
      assert.equal(spy.ribbons[0].tone, "danger");
      assert.deepEqual(spy.ribbons[0].from, { x: 140, y: 100 });
      assert.deepEqual(spy.ribbons[0].to, { x: 460, y: 100 });
      assert.ok(rafQueue.size > 0, "rAF started for active ribbon");

      // Switching to motion='static' mid-flight disposes active effects, clears canvas and stops rAF
      act(() => {
        root.render(
          createElement(Kanban, {
            label: "Board",
            columns: cols2,
            fx: "subtle",
            fxLoader: loader,
            motion: "static",
          }),
        );
      });
      assert.ok(spy.clears >= 1, "backend cleared on switch to static");
      assert.equal(spy.disposedEffects, 1, "in-flight ribbon disposed");
      assert.equal(rafQueue.size, 0, "rAF stopped on switch to static");

      // Toggling fx="none" -> "subtle" re-seeds so the very next move emits immediately
      act(() => {
        root.render(
          createElement(Kanban, {
            label: "Board",
            columns: cols2,
            fx: "none",
            fxLoader: loader,
          }),
        );
      });
      const spy2 = makeSpyBackend();
      const loader2 = async () => spy2;
      await act(async () => {
        root.render(
          createElement(Kanban, {
            label: "Board",
            columns: cols2,
            fx: "subtle",
            fxLoader: loader2,
          }),
        );
        await Promise.resolve();
      });
      act(() => {
        root.render(
          createElement(Kanban, {
            label: "Board",
            columns: cols1,
            fx: "subtle",
            fxLoader: loader2,
          }),
        );
      });
      assert.equal(
        spy2.ribbons.length,
        1,
        "first move after re-enabling fx emitted ribbon",
      );
    } finally {
      win.HTMLElement.prototype.getBoundingClientRect = origGetRect;
    }
  });

  it("FLIP is scroll-invariant, skips hidden collapsed cards, and glides visible moved cards", () => {
    const itemA = { id: "a", title: "Card A" };
    const itemB = { id: "b", title: "Card B" };
    let pageScrollY = 0;
    let boardScrollX = 0;
    const itemCoords = {
      a: { left: 20, top: 60 },
      b: { left: 320, top: 60 },
    };

    const observedTransforms = { a: [], b: [] };
    const origGetRect = win.HTMLElement.prototype.getBoundingClientRect;
    win.HTMLElement.prototype.getBoundingClientRect = function () {
      if (this.classList?.contains("m-kanban")) {
        return { left: 0, top: -pageScrollY, width: 500, height: 400 };
      }
      if (this.matches?.("li[data-kanban-item]")) {
        const id = this.getAttribute("data-kanban-item");
        if (this.style.transform) {
          observedTransforms[id].push(this.style.transform);
        }
        const hidden = Boolean(this.closest(".m-kanban-list[hidden]"));
        return hidden
          ? { left: 0, top: 0, width: 0, height: 0 }
          : {
              left: itemCoords[id].left - boardScrollX,
              top: itemCoords[id].top - pageScrollY,
              width: 240,
              height: 80,
            };
      }
      return origGetRect.call(this);
    };

    try {
      // Mount with column 2 collapsed so itemB is hidden
      act(() => {
        root.render(
          createElement(Kanban, {
            label: "Board",
            flip: true,
            columns: [
              { id: "ready", title: "Ready", items: [itemA] },
              { id: "done", title: "Done", collapsed: true, items: [itemB] },
            ],
          }),
        );
      });

      const board = host.querySelector(".m-kanban");
      const liA = host.querySelector('li[data-kanban-item="a"]');
      const liB = host.querySelector('li[data-kanban-item="b"]');

      // Scroll BOTH page and board horizontally, pass fresh columns array, and expand Done:
      // Neither stationary itemA nor newly-expanded itemB should FLIP!
      pageScrollY = 250;
      boardScrollX = 140;
      board.scrollLeft = boardScrollX;
      act(() => {
        root.render(
          createElement(Kanban, {
            label: "Board",
            flip: true,
            columns: [
              { id: "ready", title: "Ready", items: [itemA] },
              { id: "done", title: "Done", collapsed: false, items: [itemB] },
            ],
          }),
        );
      });
      assert.deepEqual(
        observedTransforms.a,
        [],
        "scrolling must not trigger FLIP on stationary cards",
      );
      assert.equal(liA.style.transition, "");
      assert.deepEqual(
        observedTransforms.b,
        [],
        "expanding a collapsed column must not FLIP from (0,0)",
      );
      assert.equal(liB.style.transition, "");

      // Now actually move itemA in content space (dx = 20 - 320 = -300, dy = 60 - 160 = -100)
      itemCoords.a = { left: 320, top: 160 };
      act(() => {
        root.render(
          createElement(Kanban, {
            label: "Board",
            flip: true,
            columns: [
              { id: "ready", title: "Ready", items: [itemA] },
              { id: "done", title: "Done", collapsed: false, items: [itemB] },
            ],
          }),
        );
      });
      assert.deepEqual(observedTransforms.a, ["translate(-300px, -100px)"]);
      assert.equal(liA.style.transform, "");
      assert.match(liA.style.transition, /transform var\(--m-duration-panel\)/);
    } finally {
      win.HTMLElement.prototype.getBoundingClientRect = origGetRect;
    }
  });
});
