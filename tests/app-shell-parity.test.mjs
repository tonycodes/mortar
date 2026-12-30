/**
 * Regression tests for DropdownItem.current, SearchTrigger / AppShell / Navbar
 * shortcut: false, AppShell account.appearance, and narrow-screen TextArea height.
 */
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { Window } from "happy-dom";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { readSource } from "./support/css.mjs";

const bootWindow = new Window({ url: "http://localhost/" });
globalThis.window = bootWindow;
globalThis.document = bootWindow.document;

const { AppShell, Dropdown, Navbar, SearchTrigger, ThemeProvider } =
  await import("../dist/index.js");
bootWindow.close();

let win;
let host;
let root;

function setupDom() {
  win = new Window({ url: "http://localhost/" });
  globalThis.window = win;
  globalThis.document = win.document;
  globalThis.Element = win.Element;
  globalThis.HTMLElement = win.HTMLElement;
  globalThis.HTMLInputElement = win.HTMLInputElement;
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
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  host = win.document.createElement("div");
  win.document.body.appendChild(host);
  root = createRoot(host);
}

async function teardownDom() {
  if (root) {
    await act(async () => {
      root.unmount();
    });
    root = null;
  }
  if (win) {
    await win.happyDOM.close();
    win = null;
  }
  host = null;
}

async function renderEl(element) {
  await act(async () => {
    root.render(element);
  });
}

async function pressCmdK() {
  await act(async () => {
    win.dispatchEvent(
      new win.KeyboardEvent("keydown", {
        key: "k",
        metaKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
}

describe("SearchTrigger / AppShell / Navbar shortcut option", () => {
  beforeEach(setupDom);
  afterEach(teardownDom);

  it("SearchTrigger binds Cmd+K by default and skips binding when shortcut is false", async () => {
    let calls = 0;
    await renderEl(
      createElement(SearchTrigger, {
        label: "Search",
        onOpen: () => {
          calls += 1;
        },
      }),
    );
    await pressCmdK();
    assert.equal(calls, 1);

    calls = 0;
    await renderEl(
      createElement(SearchTrigger, {
        label: "Search",
        shortcut: false,
        onOpen: () => {
          calls += 1;
        },
      }),
    );
    await pressCmdK();
    assert.equal(calls, 0);
  });

  it("AppShell respects search.shortcut: false without and with filter", async () => {
    let calls = 0;
    const nav = [{ label: "Home", href: "/home", current: true }];

    await renderEl(
      createElement(
        AppShell,
        {
          brand: "Acme",
          navigation: nav,
          search: {
            label: "Search",
            shortcut: false,
            onOpen: () => {
              calls += 1;
            },
          },
        },
        createElement("p", null, "Body"),
      ),
    );
    await pressCmdK();
    assert.equal(calls, 0);

    await renderEl(
      createElement(
        AppShell,
        {
          brand: "Acme",
          navigation: nav,
          filter: { label: "Find" },
          search: {
            label: "Search",
            shortcut: false,
            onOpen: () => {
              calls += 1;
            },
          },
        },
        createElement("p", null, "Body"),
      ),
    );
    await pressCmdK();
    assert.equal(calls, 0);
  });

  it("Navbar respects search.shortcut: false for both icon and bar displays", async () => {
    let calls = 0;
    const items = [{ label: "Home", href: "/home", current: true }];

    await renderEl(
      createElement(Navbar, {
        brand: "Acme",
        items,
        search: {
          display: "icon",
          shortcut: false,
          onOpen: () => {
            calls += 1;
          },
        },
      }),
    );
    await pressCmdK();
    assert.equal(calls, 0);

    await renderEl(
      createElement(Navbar, {
        brand: "Acme",
        items,
        search: {
          display: "bar",
          shortcut: false,
          onOpen: () => {
            calls += 1;
          },
        },
      }),
    );
    await pressCmdK();
    assert.equal(calls, 0);
  });
});

describe("DropdownItem.current", () => {
  beforeEach(setupDom);
  afterEach(teardownDom);

  it("marks current button and link items with aria-current and .m-menu-check", async () => {
    await renderEl(
      createElement(Dropdown, {
        label: "Projects",
        items: [
          { label: "All projects", current: true, onSelect: () => {} },
          { label: "Alert SI", onSelect: () => {} },
          { label: "Docs", href: "/docs", current: true },
        ],
      }),
    );
    const trigger = host.querySelector("button");
    await act(async () => {
      trigger.click();
    });

    const menuItems = [
      ...win.document.querySelectorAll(".m-menu button, .m-menu a"),
    ];
    const byText = (name) =>
      menuItems.find((el) => el.textContent?.includes(name));

    const all = byText("All projects");
    const alert = byText("Alert SI");
    const docs = byText("Docs");

    assert.equal(all.getAttribute("aria-current"), "true");
    assert.ok(all.querySelector(".m-menu-check"));

    assert.equal(alert.getAttribute("aria-current"), null);
    assert.equal(alert.querySelector(".m-menu-check"), null);

    assert.equal(docs.getAttribute("aria-current"), "true");
    assert.ok(docs.querySelector(".m-menu-check"));
  });
});

describe("AppShell account.appearance", () => {
  beforeEach(setupDom);
  afterEach(teardownDom);

  it("renders Appearance items inside ThemeProvider and updates appearance on select", async () => {
    await renderEl(
      createElement(
        ThemeProvider,
        { initialAppearance: "light" },
        createElement(
          AppShell,
          {
            brand: "Acme",
            navigation: [{ label: "Home", href: "/home", current: true }],
            account: {
              name: "Tony",
              subtitle: "owner",
              appearance: true,
              items: [{ label: "Sign out", onSelect: () => {} }],
            },
          },
          createElement("p", null, "Body"),
        ),
      ),
    );

    const trigger = host.querySelector(".m-sidebar-account-trigger");
    await act(async () => {
      trigger.click();
    });

    const menuButtons = [...win.document.querySelectorAll(".m-menu button")];
    const light = menuButtons.find((b) => b.textContent?.trim() === "Light");
    const dark = menuButtons.find((b) => b.textContent?.trim() === "Dark");
    const system = menuButtons.find((b) => b.textContent?.trim() === "System");

    assert.ok(light && dark && system);
    assert.equal(light.getAttribute("aria-current"), "true");
    assert.equal(dark.getAttribute("aria-current"), null);

    await act(async () => {
      dark.click();
    });

    assert.equal(
      win.document.documentElement.getAttribute("data-mortar-appearance"),
      "dark",
    );
  });

  it("renders safely without ThemeProvider and omits Appearance items", async () => {
    await renderEl(
      createElement(
        AppShell,
        {
          brand: "Acme",
          navigation: [{ label: "Home", href: "/home", current: true }],
          account: {
            name: "Tony",
            appearance: true,
            items: [{ label: "Sign out", onSelect: () => {} }],
          },
        },
        createElement("p", null, "Body"),
      ),
    );

    const trigger = host.querySelector(".m-sidebar-account-trigger");
    await act(async () => {
      trigger.click();
    });

    const labels = [...win.document.querySelectorAll(".m-menu button")].map(
      (b) => b.textContent?.trim(),
    );
    assert.deepEqual(labels, ["Sign out"]);
  });
});

describe("Narrow-screen TextArea minimum height", () => {
  it("keeps TextArea min-height at 110px and does not reduce it to 44px under max-width: 760px", async () => {
    const css = await readSource("src/foundation.css");
    assert.match(css, /\.m-field\s+textarea\s*\{[^}]*min-height:\s*110px/);
    const mobileBlock = css.match(
      /@media\s*\(max-width:\s*760px\)\s*\{([\s\S]*?)\n  \}/,
    )?.[1];
    assert.ok(mobileBlock, "expected @media (max-width: 760px) block");
    // TextArea keeps font-size: 16px on phones without overriding its 110px min-height.
    assert.match(mobileBlock, /\.m-field\s+textarea[\s\S]*?font-size:\s*16px/);
    const minHeightRule = mobileBlock.match(
      /([^{}]*)\{[^}]*min-height:\s*44px[^}]*\}/g,
    );
    assert.ok(minHeightRule && minHeightRule.length > 0);
    for (const rule of minHeightRule) {
      assert.doesNotMatch(rule, /textarea/);
    }
  });
});

describe("Inset AppShell sticky descendants", () => {
  it("uses overflow: clip on inset main and exposes --m-sticky-top for the sticky header", async () => {
    const css = await readSource("src/application.css");
    assert.match(
      css,
      /\.m-app-shell\[data-layout="inset"\]\s*>\s*\.m-app-main\s*\{[^}]*overflow:\s*clip;/,
    );
    assert.match(
      css,
      /\.m-app-shell\[data-layout="inset"\]\s*>\s*\.m-app-main:has\(>\s*\.m-app-header\)\s*\{[^}]*--m-sticky-top:/,
    );
  });
});
