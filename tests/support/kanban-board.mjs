// A Kanban board in happy-dom with a layout model. happy-dom lays nothing out,
// so this answers getBoundingClientRect, offsets, canvas sizes and running CSS
// transitions as a browser would, on a clock only the test moves. Cards are
// found by title, so tests describe what a viewer sees, not the markup.
import assert from "node:assert/strict";
import { mock } from "node:test";
import { Window } from "happy-dom";
import * as THREE from "three";
import { declaration, readSource, selectorBody } from "./css.mjs";

// Headless UI reads the DOM when it is first imported, so make one first.
const boot = new Window({ url: "http://localhost/" });
Object.assign(globalThis, { window: boot, document: boot.document });
const { act, createElement } = await import("react");
const { createRoot } = await import("react-dom/client");
const { Kanban } = await import("../../dist/index.js");
// Absent until Kanban has effects; mountBoard reports that as a failed check.
const effects = await import("../../dist/kanban-fx.js").catch((error) => {
  if (error.code !== "ERR_MODULE_NOT_FOUND") throw error;
  return {};
});
const css = await readSource("src/data.css");

export const BOARD = { left: 40, top: 30, width: 700, height: 400 };
const CARD = { width: 280, height: 80 };
const HEADER = { width: 300, height: 32 };
const GLIDE_MS = 280; // --m-duration-panel
const FRAME_MS = 16;
const START = Date.UTC(2026, 0, 1);

/** Mounts a board. `t` is the test context; everything is undone after it. */
export function mountBoard(t, { dpr = 1 } = {}) {
  const win = new Window({ url: "http://localhost/" });
  const proto = win.HTMLElement.prototype;
  let clock = 0;
  mock.timers.enable({ apis: ["setTimeout", "Date"], now: START });
  mock.method(performance, "now", () => clock);

  const frames = new Map();
  let requested = 0;
  const globals = {
    window: win,
    document: win.document,
    IS_REACT_ACT_ENVIRONMENT: true,
    getComputedStyle: win.getComputedStyle.bind(win),
    requestAnimationFrame: (callback) => {
      frames.set(++requested, callback);
      return requested;
    },
    cancelAnimationFrame: (id) => frames.delete(id),
    ResizeObserver: class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  };
  for (const name of ["Node", "Element", "HTMLElement", "Event"])
    globals[name] = win[name];
  const saved = Object.keys(globals).map((name) => [
    name,
    Object.getOwnPropertyDescriptor(globalThis, name),
  ]);
  for (const [name, value] of Object.entries(globals))
    Object.defineProperty(globalThis, name, {
      value,
      configurable: true,
      writable: true,
    });
  for (const name of ["requestAnimationFrame", "cancelAnimationFrame"])
    win[name] = globals[name];
  win.matchMedia = () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  });
  Object.defineProperty(win, "devicePixelRatio", { value: dpr });

  const host = win.document.createElement("div");
  win.document.body.append(host);
  const root = createRoot(host);
  const page = { x: 0, y: 0 };
  const board = () => host.querySelector(".m-kanban");
  const cards = () => [...host.querySelectorAll(".m-kanban-list > li")];

  // --- Layout -------------------------------------------------------------
  const isCard = (el) => el.matches(".m-kanban-list > li");
  /** Position in the board's scrolled content, ignoring transforms. */
  function contentBox(el) {
    const column = el.closest(".m-kanban-column");
    if (!column || el.closest("[hidden]")) return null;
    const x =
      16 +
      [...column.parentNode.children]
        .filter((node) => node.matches(".m-kanban-column"))
        .indexOf(column) *
        320;
    if (isCard(el))
      return {
        left: x + 10,
        top: 60 + [...el.parentNode.children].indexOf(el) * 100,
        ...CARD,
      };
    return { left: x, top: 16, ...HEADER };
  }

  const translate = (el) => {
    const match = el.style.transform.match(
      /^translate(?:3d)?\(\s*(-?[\d.]+)(?:px)?(?:\s*,\s*(-?[\d.]+)(?:px)?)?/,
    );
    if (!match) {
      assert.ok(
        ["", "none"].includes(el.style.transform),
        `the layout model can't read transform "${el.style.transform}"`,
      );
      return { x: 0, y: 0 };
    }
    return { x: Number(match[1]), y: Number(match[2] ?? 0) };
  };
  const glides = new Map();
  const glideOffset = ({ from, target, start }) => {
    const p = Math.min(1, (clock - start) / GLIDE_MS);
    return {
      x: from.x + (target.x - from.x) * p,
      y: from.y + (target.y - from.y) * p,
    };
  };
  /** The card's transform now, starting or cancelling a CSS transition. */
  function cardOffset(el) {
    const target = translate(el);
    const last = glides.get(el);
    const animates = /transform|all/.test(el.style.transition);
    if (!animates || !last) {
      glides.set(el, { from: target, target, start: -Infinity });
      return target;
    }
    if (last.target.x !== target.x || last.target.y !== target.y)
      glides.set(el, {
        from: glideOffset(last),
        target,
        start: clock,
        running: true,
      });
    return glideOffset(glides.get(el));
  }

  const rect = (left, top, width, height) => ({
    left,
    top,
    width,
    height,
    x: left,
    y: top,
    right: left + width,
    bottom: top + height,
  });
  /** What CSS lays the canvas out at: its own style, the sheet, or its buffer. */
  function canvasSize(canvas) {
    const sheet = selectorBody(css, `.${canvas.className}`);
    return ["width", "height"].map((side) => {
      const value = canvas.style[side] || declaration(sheet, side);
      if (!value || value === "auto") return canvas[side];
      if (value === "100%") return BOARD[side];
      assert.match(value, /^[\d.]+px$/, `the layout model can't read ${value}`);
      return parseFloat(value);
    });
  }
  proto.getBoundingClientRect = function () {
    const origin = { x: BOARD.left - page.x, y: BOARD.top - page.y };
    if (this === board())
      return rect(origin.x, origin.y, BOARD.width, BOARD.height);
    origin.x -= board()?.scrollLeft ?? 0;
    origin.y -= board()?.scrollTop ?? 0;
    if (this.tagName === "CANVAS") {
      const { x, y } = translate(this);
      return rect(origin.x + x, origin.y + y, ...canvasSize(this));
    }
    const box = contentBox(this);
    if (!box) return rect(0, 0, 0, 0);
    const { x, y } = isCard(this) ? cardOffset(this) : { x: 0, y: 0 };
    return rect(
      origin.x + box.left + x,
      origin.y + box.top + y,
      box.width,
      box.height,
    );
  };
  const define = (name, get) =>
    Object.defineProperty(proto, name, { configurable: true, get });
  define("offsetParent", board);
  for (const side of ["left", "top", "width", "height"])
    define(`offset${side[0].toUpperCase()}${side.slice(1)}`, function () {
      return contentBox(this)?.[side] ?? 0;
    });
  for (const side of ["width", "height"])
    define(`client${side[0].toUpperCase()}${side.slice(1)}`, function () {
      return this === board() ? BOARD[side] : 0;
    });

  // --- Effects: real Three.js scenes, with only the WebGL renderer faked ---
  const renderers = [];
  class WebGLRenderer {
    #ratio = 1;
    #size = [300, 150];
    draws = 0;
    constructor({ canvas }) {
      this.canvas = canvas;
      renderers.push(this);
    }
    setPixelRatio(ratio) {
      this.#ratio = ratio;
      this.setSize(...this.#size, false);
    }
    // As three's own setSize: the buffer takes the pixel ratio, and the CSS
    // size is set only when updateStyle is true.
    setSize(width, height, updateStyle = true) {
      this.#size = [width, height];
      this.canvas.width = Math.floor(width * this.#ratio);
      this.canvas.height = Math.floor(height * this.#ratio);
      if (updateStyle) {
        this.canvas.style.width = `${width}px`;
        this.canvas.style.height = `${height}px`;
      }
    }
    render(scene, camera) {
      this.draws++;
      const box = this.canvas.getBoundingClientRect();
      this.drawn = scene.children.map((mesh) => {
        const { x, y } = mesh.position.clone().project(camera);
        return {
          x: box.left + ((x + 1) / 2) * box.width,
          y: box.top + ((1 - y) / 2) * box.height,
        };
      });
    }
    clear() {
      this.drawn = [];
    }
    dispose() {}
  }
  const loader = async (...canvases) =>
    effects.createThreeKanbanBackend({ ...THREE, WebGLRenderer }, ...canvases);

  // --- What tests use ------------------------------------------------------
  const flush = () => cards().forEach((el) => el.getBoundingClientRect());
  const card = (title) => {
    const el = cards().find((item) => item.textContent.includes(title));
    assert.ok(el, `card "${title}" is on the board`);
    return el;
  };
  const api = {
    /** Renders `{ column title: [card title or item] }`; `*` collapses it. */
    async render(columns, props = {}) {
      if (props.fx)
        assert.equal(
          typeof effects.createThreeKanbanBackend,
          "function",
          "Kanban has no move effects to check: dist/kanban-fx.js is missing",
        );
      await act(async () =>
        root.render(
          createElement(Kanban, {
            label: "Deliveries",
            ...(props.fx && { fxLoader: loader }),
            ...props,
            columns: Object.entries(columns).map(([name, items]) => ({
              id: name.replace(/\*$/, ""),
              title: name.replace(/\*$/, ""),
              collapsed: name.endsWith("*"),
              items: items.map((item) =>
                typeof item === "string" ? { id: item, title: item } : item,
              ),
            })),
          }),
        ),
      );
      flush();
    },
    /** Moves the clock on, running timers, frames and ended transitions. */
    advance(ms) {
      for (let left = ms; left > 0; left -= FRAME_MS)
        act(() => {
          const step = Math.min(FRAME_MS, left);
          clock += step;
          mock.timers.tick(step);
          const due = [...frames.values()];
          frames.clear();
          due.forEach((callback) => callback(clock));
          flush();
          for (const [el, glide] of glides)
            if (glide.running && clock - glide.start >= GLIDE_MS) {
              glide.running = false;
              const event = new win.Event("transitionend", { bubbles: true });
              event.propertyName = "transform";
              el.dispatchEvent(event);
            }
        });
    },
    scrollBoard(left) {
      act(() => {
        board().scrollLeft = left;
        board().dispatchEvent(new win.Event("scroll"));
      });
    },
    scrollPage(y) {
      page.y = y;
      act(() => void win.dispatchEvent(new win.Event("scroll")));
    },
    /** Where the card is on screen, part-way through a glide or not. */
    at(title) {
      const { left, top } = card(title).getBoundingClientRect();
      return { left, top };
    },
    centre(title) {
      const { left, top } = api.at(title);
      return { x: left + CARD.width / 2, y: top + CARD.height / 2 };
    },
    canvases: () => [...host.querySelectorAll("canvas")],
    /** The centres, on screen, of what the under or over canvas last drew. */
    drawn: (layer) =>
      renderers.findLast((r) => r.canvas.className.endsWith(layer))?.drawn ??
      [],
    draws: () => renderers.reduce((sum, r) => sum + r.draws, 0),
    frames: () => ({ requested, pending: frames.size }),
  };
  t.after(() => {
    act(() => root.unmount());
    mock.timers.reset();
    mock.restoreAll();
    for (const [name, descriptor] of saved)
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    win.close();
  });
  return api;
}

export function assertNear(actual, expected, message) {
  assert.ok(actual, `${message}: nothing is there`);
  for (const axis of Object.keys(expected))
    assert.ok(
      Math.abs(actual[axis] - expected[axis]) <= 1,
      `${message}: ${JSON.stringify(actual)} is not at ${JSON.stringify(expected)}`,
    );
}
