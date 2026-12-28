/**
 * Fast Playwright-free DOM interaction & ARIA test suite powered by happy-dom.
 * Runs in < 1 second in pure Node without spinning up Chromium or rebuilding
 * the playground.
 */
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { Window } from "happy-dom";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";

// Bootstrap a DOM environment before importing @headlessui/react (via dist/index.js),
// because Headless UI caches `env.isServer` at module evaluation time.
const bootWindow = new Window({ url: "http://localhost/" });
globalThis.window = bootWindow;
globalThis.document = bootWindow.document;

const {
  AppSwitcher,
  Button,
  CatalogGallery,
  DocsShell,
  EcosystemSection,
  LiveStage,
  MagicLinkForm,
  StatusStepper,
  ThemeProvider,
  Timeline,
} = await import("../dist/index.js");
const { SurfaceRenderer } = await import("../dist/spec.js");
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
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  host = win.document.createElement("div");
  win.document.body.appendChild(host);
  root = createRoot(host);
}

function teardownDom() {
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
}

describe("fast happy-dom interactive contracts", () => {
  beforeEach(setupDom);
  afterEach(teardownDom);

  it("AppSwitcher portals menu to document.body and closes on Escape", () => {
    const apps = [
      { id: "a", name: "Alpha", domain: "alpha.test", href: "#a" },
      { id: "b", name: "Beta", domain: "beta.test", href: "#b" },
    ];
    act(() => {
      root.render(createElement(AppSwitcher, { apps, activeId: "a" }));
    });
    const trigger = host.querySelector("button[aria-haspopup='menu']");
    assert.ok(trigger, "trigger button should render");
    assert.equal(trigger.getAttribute("aria-expanded"), "false");

    act(() => {
      trigger.click();
    });
    assert.equal(trigger.getAttribute("aria-expanded"), "true");
    const menu = document.body.querySelector(".m-app-switcher-menu");
    assert.ok(menu, "menu should portal to document.body");
    assert.equal(host.contains(menu), false, "menu must be outside host");
    assert.equal(
      menu.querySelector("a[aria-current='page']")?.getAttribute("href"),
      "#a",
    );

    act(() => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });
    assert.equal(document.body.querySelector(".m-app-switcher-menu"), null);
  });

  it("LiveStage switches tabs and preserves fixed height", () => {
    act(() => {
      root.render(
        createElement(LiveStage, {
          title: "Pipeline",
          intervalMs: 0,
          height: 320,
          stages: [
            { id: "s1", label: "Step 1", code: "first-code" },
            { id: "s2", label: "Step 2", code: "second-code" },
          ],
        }),
      );
    });
    const stage = host.querySelector(".m-live-stage");
    assert.equal(stage.style.height, "320px");
    assert.ok(host.textContent.includes("first-code"));

    const tabs = host.querySelectorAll("button[role='tab']");
    act(() => {
      tabs[1].click();
    });
    assert.equal(tabs[1].getAttribute("aria-selected"), "true");
    assert.ok(host.textContent.includes("second-code"));
  });

  const press = (target, key) =>
    act(() => {
      target.dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
      );
    });

  it("AppSwitcher moves focus into the menu, roves with arrow keys and closes on Tab", () => {
    const apps = [
      { id: "a", name: "Alpha", href: "/a" },
      { id: "b", name: "Beta", href: "/b" },
      { id: "c", name: "Gamma", href: "/c" },
    ];
    act(() => {
      root.render(createElement(AppSwitcher, { apps, activeId: "b" }));
    });
    const trigger = host.querySelector("button[aria-haspopup='menu']");
    act(() => trigger.click());
    const focused = () => document.activeElement?.getAttribute("href");
    assert.equal(focused(), "/b", "the current app takes focus");
    press(document.activeElement, "ArrowDown");
    assert.equal(focused(), "/c");
    press(document.activeElement, "ArrowDown");
    assert.equal(focused(), "/a", "wraps to the first");
    press(document.activeElement, "ArrowUp");
    assert.equal(focused(), "/c", "wraps to the last");
    press(document.activeElement, "Home");
    assert.equal(focused(), "/a");
    press(document.activeElement, "End");
    assert.equal(focused(), "/c");
    press(document.activeElement, "Tab");
    assert.equal(document.querySelector(".m-app-switcher-menu"), null);
    assert.ok(document.activeElement === trigger);
  });

  it("suite links follow the navigate adapter, and the AppSwitcher menu keeps a container's brand", () => {
    const visited = [];
    act(() => {
      root.render(
        createElement(
          ThemeProvider,
          {
            scope: "container",
            brand: "green",
            navigate: (href) => void visited.push(href),
          },
          createElement(AppSwitcher, {
            apps: [
              { id: "a", name: "Alpha", href: "/a" },
              { id: "b", name: "Beta", href: "/b" },
            ],
            activeId: "a",
          }),
          createElement(EcosystemSection, {
            title: "Suite",
            items: [{ id: "e", name: "Echo", summary: "S", href: "/eco" }],
          }),
          createElement(CatalogGallery, {
            items: [{ id: "c", title: "Card", href: "/cat" }],
          }),
        ),
      );
    });
    act(() => host.querySelector("a.m-ecosystem-link").click());
    act(() => host.querySelector("a.m-catalog-card-foot").click());
    act(() => host.querySelector(".m-app-switcher-trigger").click());
    const menu = document.querySelector(".m-app-switcher-menu");
    assert.equal(
      menu.closest("[data-mortar-brand]")?.getAttribute("data-mortar-brand"),
      "green",
    );
    assert.equal(document.activeElement?.getAttribute("href"), "/a");
    act(() => menu.querySelector("a[href='/b']").click());
    assert.deepEqual(visited, ["/eco", "/cat", "/b"]);
    assert.equal(document.querySelector(".m-app-switcher-menu"), null);
  });

  const stages = [
    { id: "s1", label: "One", code: "first" },
    { id: "s2", label: "Two", code: "second" },
  ];
  const selectedTab = () =>
    host.querySelector("[role='tab'][aria-selected='true']").textContent;
  const wait = (ms) =>
    act(async () => {
      await new Promise((resolve) => setTimeout(resolve, ms));
    });

  it("LiveStage cycles until paused", async () => {
    act(() => {
      root.render(
        createElement(LiveStage, { title: "Demo", intervalMs: 200, stages }),
      );
    });
    await wait(300);
    assert.equal(selectedTab(), "Two");
    const toggle = host.querySelector(".m-live-stage-toggle");
    assert.equal(toggle.textContent, "Pause stages");
    act(() => toggle.click());
    assert.equal(toggle.textContent, "Play stages");
    const at = selectedTab();
    await wait(450);
    assert.equal(selectedTab(), at);
  });

  it("LiveStage does not cycle under reduced motion", async () => {
    win.matchMedia = (media) => ({
      media,
      matches: media.includes("reduce"),
      addEventListener() {},
      removeEventListener() {},
    });
    act(() => {
      root.render(
        createElement(LiveStage, { title: "Demo", intervalMs: 40, stages }),
      );
    });
    await wait(150);
    assert.equal(selectedTab(), "One");
    assert.equal(host.querySelector(".m-live-stage-toggle"), null);
  });

  it("LiveStage tabs control a labelled panel and follow arrow keys", () => {
    act(() => {
      root.render(
        createElement(LiveStage, { title: "Demo", intervalMs: 0, stages }),
      );
    });
    const tabs = [...host.querySelectorAll("[role='tab']")];
    const panel = host.querySelector("[role='tabpanel']");
    assert.equal(tabs[0].getAttribute("aria-controls"), panel.id);
    assert.equal(panel.getAttribute("aria-labelledby"), tabs[0].id);
    assert.deepEqual(
      tabs.map((tab) => tab.tabIndex),
      [0, -1],
    );
    act(() => tabs[0].focus());
    press(tabs[0], "ArrowRight");
    assert.equal(selectedTab(), "Two");
    assert.ok(document.activeElement === tabs[1]);
    assert.equal(panel.getAttribute("aria-labelledby"), tabs[1].id);
  });

  it("StatusStepper keeps its alert mounted and returns focus to the step", () => {
    act(() => {
      root.render(
        createElement(StatusStepper, {
          steps: [
            { id: "a", label: "Todo" },
            { id: "b", label: "Done" },
          ],
          currentId: "a",
          onChange: () => {},
        }),
      );
    });
    const alert = host.querySelector("[role='alert']");
    assert.equal(alert.childNodes.length, 0, "mounted and empty");
    const step = host.querySelectorAll(".m-status-step")[1];
    for (const name of ["Cancel", "Confirm"]) {
      act(() => step.click());
      assert.ok(host.querySelector("[role='alert']") === alert);
      const button = [...alert.querySelectorAll("button")].find(
        (b) => b.textContent.trim() === name,
      );
      act(() => button.focus());
      act(() => button.click());
      assert.ok(document.activeElement === step, name);
      assert.equal(alert.childNodes.length, 0);
    }
  });

  it("MagicLinkForm submits email and announces status in role=status", async () => {
    let submitted = null;
    act(() => {
      root.render(
        createElement(MagicLinkForm, {
          onSubmit: async (email) => {
            submitted = email;
          },
        }),
      );
    });
    const input = host.querySelector("input[type='email']");
    const form = host.querySelector("form");
    const nativeSetter = Object.getOwnPropertyDescriptor(
      win.HTMLInputElement.prototype,
      "value",
    ).set;
    act(() => {
      nativeSetter.call(input, "  dev@example.com  ");
      input.dispatchEvent(new win.InputEvent("input", { bubbles: true }));
    });
    await act(async () => {
      form.dispatchEvent(
        new win.Event("submit", { bubbles: true, cancelable: true }),
      );
    });
    assert.equal(submitted, "dev@example.com");
    const status = host.querySelector("[role='status']");
    assert.ok(status.textContent.includes("dev@example.com"));
  });

  it("SurfaceRenderer dispatches declarative actions on click", () => {
    const dispatched = [];
    const spec = {
      surfaceId: "act",
      root: "btn",
      nodes: {
        btn: {
          type: "Button",
          props: {
            children: "Approve",
            action: { name: "decision.approve", payload: { id: "d-1" } },
          },
        },
      },
    };
    act(() => {
      root.render(
        createElement(SurfaceRenderer, {
          spec,
          state: {},
          registry: { Button },
          onAction: (a) => dispatched.push(a),
        }),
      );
    });
    const btn = host.querySelector("button");
    act(() => {
      btn.click();
    });
    assert.deepEqual(dispatched, [
      { name: "decision.approve", payload: { id: "d-1" } },
    ]);
  });

  it("ThemeProvider applies surface='glass' on container scope", () => {
    act(() => {
      root.render(
        createElement(
          ThemeProvider,
          { scope: "container", surface: "glass" },
          createElement("span", null, "glass"),
        ),
      );
    });
    const wrapper = host.querySelector("[data-mortar-surface='glass']");
    assert.ok(wrapper, "ThemeProvider should emit data-mortar-surface='glass'");
  });

  it("StatusStepper requires inline confirmation before calling onChange", () => {
    const changes = [];
    const steps = [
      { id: "todo", label: "Todo" },
      { id: "review", label: "In Review" },
      { id: "done", label: "Done" },
    ];
    act(() => {
      root.render(
        createElement(StatusStepper, {
          steps,
          currentId: "todo",
          confirmBeforeChange: true,
          onChange: (id) => changes.push(id),
        }),
      );
    });
    const stepBtns = host.querySelectorAll(".m-status-step");
    act(() => {
      stepBtns[2].click();
    });
    // Must not fire before user confirms
    assert.deepEqual(changes, []);
    const confirmAlert = host.querySelector(".m-status-confirm[role='alert']");
    assert.ok(confirmAlert, "inline confirmation prompt should appear");

    const confirmBtn = Array.from(
      host.querySelectorAll(".m-status-confirm-actions button"),
    ).find((b) => b.textContent?.trim() === "Confirm");
    assert.ok(confirmBtn, "Confirm button should be rendered");
    act(() => {
      confirmBtn.click();
    });
    assert.deepEqual(changes, ["done"]);
  });

  it("Timeline renders grouped milestones and handles item selection", () => {
    let selected = false;
    act(() => {
      root.render(
        createElement(Timeline, {
          title: "Milestones",
          columns: ["Apr", "May", "Jun"],
          items: [
            {
              id: "m1",
              group: "Business Goals",
              label: "Launch v2",
              start: 10,
              span: 40,
              progress: 75,
              target: "May 15",
              onSelect: () => {
                selected = true;
              },
            },
          ],
        }),
      );
    });
    assert.ok(host.textContent.includes("Business Goals"));
    assert.ok(host.textContent.includes("May 15"));
    const itemBtn = host.querySelector(".m-timeline-item-btn");
    act(() => {
      itemBtn.click();
    });
    assert.equal(selected, true);
  });

  it("DocsShell mobile drawer renders sidebarHeader and closes on custom sidebarContent link click (#365)", () => {
    act(() => {
      root.render(
        createElement(
          DocsShell,
          {
            brand: "Docs",
            layout: "inset",
            sidebarHeader: createElement(
              "div",
              { "data-testid": "custom-header" },
              "Workspace Switcher",
            ),
            sidebarToolbar: createElement(
              "div",
              { "data-testid": "custom-toolbar" },
              "Version 2.0",
            ),
            sidebarContent: createElement(
              "nav",
              null,
              createElement(
                "a",
                {
                  href: "#getting-started",
                  onClick: (e) => e.preventDefault(),
                },
                createElement("span", null, "Getting Started"),
              ),
              createElement("button", { type: "button" }, "Expand group"),
            ),
            sidebarFooter: createElement(
              "div",
              { "data-testid": "custom-footer" },
              "Settings",
            ),
          },
          createElement("p", null, "Page body"),
        ),
      );
    });

    const menuBtn = host.querySelector("button.m-menu-trigger");
    assert.ok(menuBtn, "Menu button should be rendered");
    assert.equal(menuBtn.getAttribute("aria-expanded"), "false");

    act(() => {
      menuBtn.click();
    });
    assert.equal(menuBtn.getAttribute("aria-expanded"), "true");

    const drawer = document.body.querySelector(".m-docs-drawer");
    assert.ok(drawer, "Mobile drawer should open");
    assert.ok(
      drawer.querySelector("[data-testid='custom-header']"),
      "sidebarHeader must render inside mobile drawer",
    );
    assert.ok(
      drawer.querySelector("[data-testid='custom-toolbar']"),
      "sidebarToolbar must render inside mobile drawer",
    );
    assert.ok(
      drawer.querySelector("[data-testid='custom-footer']"),
      "sidebarFooter must render inside mobile drawer",
    );

    // Non-link buttons inside sidebarContent (like tree expand chevrons) must keep the drawer open.
    const expandBtn = Array.from(drawer.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "Expand group",
    );
    assert.ok(expandBtn, "custom button inside sidebarContent should exist");
    act(() => {
      expandBtn.click();
    });
    assert.equal(
      menuBtn.getAttribute("aria-expanded"),
      "true",
      "clicking a non-link control in sidebarContent should not close the drawer",
    );

    // Clicking a nested element inside a navigation link in custom sidebarContent must auto-close the drawer.
    const navLinkSpan = drawer.querySelector("a[href='#getting-started'] span");
    assert.ok(
      navLinkSpan,
      "custom navigation link label should exist in mobile drawer",
    );
    act(() => {
      navLinkSpan.click();
    });
    assert.equal(
      menuBtn.getAttribute("aria-expanded"),
      "false",
      "clicking a link inside custom sidebarContent must close the mobile drawer",
    );
  });
});
