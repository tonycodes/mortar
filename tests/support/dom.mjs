/**
 * Shared happy-dom environment helper for interactive DOM tests.
 * Bootstraps a DOM before importing `react-dom/client` and `@headlessui/react`
 * (via `../../dist/index.js`), because both cache DOM detection at module
 * evaluation time.
 */
import { Window } from "happy-dom";
import { act } from "react";

export function installGlobals(win) {
  globalThis.window = win;
  globalThis.document = win.document;
  globalThis.Element = win.Element;
  globalThis.HTMLElement = win.HTMLElement;
  globalThis.HTMLInputElement = win.HTMLInputElement;
  globalThis.HTMLTextAreaElement = win.HTMLTextAreaElement;
  globalThis.HTMLButtonElement = win.HTMLButtonElement;
  globalThis.SVGElement = win.SVGElement;
  globalThis.Node = win.Node;
  globalThis.NodeFilter = win.NodeFilter;
  globalThis.DocumentFragment = win.DocumentFragment;
  globalThis.MutationObserver = win.MutationObserver;
  globalThis.ResizeObserver =
    win.ResizeObserver ??
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  globalThis.getComputedStyle = win.getComputedStyle.bind(win);
  globalThis.requestAnimationFrame = (cb) =>
    setTimeout(() => cb(Date.now()), 0);
  globalThis.cancelAnimationFrame = (id) => clearTimeout(id);
  globalThis.Event = win.Event;
  globalThis.InputEvent = win.InputEvent;
  globalThis.MouseEvent = win.MouseEvent;
  globalThis.KeyboardEvent = win.KeyboardEvent;
  globalThis.FocusEvent = win.FocusEvent;
  globalThis.PointerEvent = win.PointerEvent ?? win.MouseEvent;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
}

const bootWindow = new Window({ url: "http://localhost/" });
installGlobals(bootWindow);
const { createRoot } = await import("react-dom/client");
const builtUi = await import("../../dist/index.js");
bootWindow.close();

export async function loadBuiltUi() {
  return builtUi;
}

export function createDomHarness() {
  let win;
  let host;
  let root;

  return {
    setup() {
      win = new Window({ url: "http://localhost/" });
      installGlobals(win);
      host = win.document.createElement("div");
      win.document.body.appendChild(host);
      root = createRoot(host);
    },
    teardown() {
      if (root) {
        act(() => root.unmount());
        root = undefined;
      }
      if (host) {
        host.remove();
        host = undefined;
      }
      win?.close();
      win = undefined;
    },
    render(element) {
      act(() => {
        root.render(element);
      });
    },
    get win() {
      return win;
    },
    get doc() {
      return win.document;
    },
    get host() {
      return host;
    },
    setInputValue(input, value) {
      const proto =
        input.tagName === "TEXTAREA"
          ? win.HTMLTextAreaElement.prototype
          : win.HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, "value").set;
      act(() => {
        setter.call(input, value);
        input.dispatchEvent(new win.InputEvent("input", { bubbles: true }));
      });
    },
  };
}
