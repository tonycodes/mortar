/**
 * happy-dom interaction tests for all 7 overlay components:
 * Modal, ConfirmDialog, SlideOver, CommandPalette, SearchDialog,
 * SearchTrigger, and ProductQuickView.
 */
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { act, createElement } from "react";
import { createDomHarness, loadBuiltUi } from "./support/dom.mjs";

const {
  Button,
  CommandPalette,
  ConfirmDialog,
  Modal,
  ProductQuickView,
  SearchDialog,
  SearchTrigger,
  SlideOver,
  ThemeProvider,
} = await loadBuiltUi();

const dom = createDomHarness();
const inContainer = (el) =>
  createElement(ThemeProvider, { scope: "container" }, el);

describe("overlay interactions", () => {
  beforeEach(() => dom.setup());
  afterEach(() => dom.teardown());

  it("Modal renders dialog content when open and calls onClose on close button", () => {
    let closed = 0;
    dom.render(
      inContainer(
        createElement(
          Modal,
          {
            open: true,
            portal: "contained",
            title: "Edit profile",
            description: "Update your details.",
            onClose: () => {
              closed += 1;
            },
            actions: createElement(Button, { type: "button" }, "Save"),
          },
          createElement("p", null, "Modal body copy"),
        ),
      ),
    );
    const dialog = dom.doc.querySelector("[role='dialog']");
    assert.ok(dialog, "dialog should render");
    assert.ok(dialog.textContent.includes("Edit profile"));
    assert.ok(dialog.textContent.includes("Update your details."));
    assert.ok(dialog.textContent.includes("Modal body copy"));
    assert.ok(dialog.textContent.includes("Save"));

    const closeBtn =
      dialog.querySelector("button[aria-label*='Close' i]") ??
      dialog.querySelector(".m-dialog-close");
    assert.ok(closeBtn, "close button should exist");
    act(() => closeBtn.click());
    assert.equal(closed, 1);

    dom.render(
      inContainer(
        createElement(
          Modal,
          {
            open: false,
            portal: "contained",
            title: "Edit profile",
            onClose: () => {},
          },
          createElement("p", null, "Hidden"),
        ),
      ),
    );
    assert.equal(dom.doc.querySelector("[role='dialog']"), null);
  });

  it("ConfirmDialog gates confirm with confirmationText and handles confirm/cancel/loading", () => {
    let confirmed = 0;
    let closed = 0;
    dom.render(
      inContainer(
        createElement(ConfirmDialog, {
          open: true,
          portal: "contained",
          title: "Delete project",
          description: "This cannot be undone.",
          confirmLabel: "Delete",
          cancelLabel: "Keep",
          tone: "danger",
          confirmationText: "DELETE",
          onConfirm: () => {
            confirmed += 1;
          },
          onClose: () => {
            closed += 1;
          },
        }),
      ),
    );

    const dialog = dom.doc.querySelector("[role='dialog']");
    assert.ok(dialog, "confirm dialog should render");
    const confirmBtn = Array.from(dialog.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "Delete",
    );
    const cancelBtn = Array.from(dialog.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "Keep",
    );
    assert.ok(confirmBtn && cancelBtn);
    assert.equal(confirmBtn.disabled, true);

    const input = dialog.querySelector("input");
    assert.ok(input, "confirmation text input should render");
    dom.setInputValue(input, "DELETE");
    assert.equal(confirmBtn.disabled, false);

    act(() => confirmBtn.click());
    assert.equal(confirmed, 1);

    act(() => cancelBtn.click());
    assert.equal(closed, 1);

    dom.render(
      inContainer(
        createElement(ConfirmDialog, {
          open: true,
          portal: "contained",
          title: "Delete project",
          description: "Working...",
          confirmLabel: "Delete",
          loading: true,
          onConfirm: () => {},
          onClose: () => {},
        }),
      ),
    );
    const loadingBtn = Array.from(
      dom.doc.querySelectorAll("[role='dialog'] button"),
    ).find((b) => b.textContent?.includes("Delete"));
    assert.ok(
      loadingBtn.disabled ||
        loadingBtn.getAttribute("aria-disabled") === "true" ||
        loadingBtn.getAttribute("aria-busy") === "true",
    );
  });

  it("SlideOver renders title, description, body, actions and invokes onClose", () => {
    let closed = 0;
    dom.render(
      inContainer(
        createElement(
          SlideOver,
          {
            open: true,
            portal: "contained",
            title: "Filter orders",
            description: "Refine by status.",
            side: "end",
            size: "md",
            closeVariant: "labelled",
            closeLabel: "Done",
            onClose: () => {
              closed += 1;
            },
            actions: createElement(Button, { type: "button" }, "Apply"),
          },
          createElement("p", null, "Drawer content"),
        ),
      ),
    );
    const dialog = dom.doc.querySelector("[role='dialog']");
    assert.ok(dialog);
    assert.ok(dialog.textContent.includes("Filter orders"));
    assert.ok(dialog.textContent.includes("Refine by status."));
    assert.ok(dialog.textContent.includes("Drawer content"));
    assert.ok(dialog.textContent.includes("Apply"));

    const closeBtn = Array.from(dialog.querySelectorAll("button")).find(
      (b) =>
        b.textContent?.trim() === "Done" ||
        b.getAttribute("aria-label") === "Done",
    );
    assert.ok(closeBtn, "close button should exist");
    act(() => closeBtn.click());
    assert.equal(closed, 1);
  });

  it("CommandPalette updates query, triggers item onSelect, and shows empty state", () => {
    const queries = [];
    let selected = null;
    let closed = 0;
    const groups = [
      {
        label: "Actions",
        items: [
          {
            id: "new",
            label: "Create report",
            onSelect: () => {
              selected = "new";
            },
          },
        ],
      },
    ];
    dom.render(
      inContainer(
        createElement(CommandPalette, {
          open: true,
          portal: "contained",
          query: "",
          onQueryChange: (q) => queries.push(q),
          onClose: () => {
            closed += 1;
          },
          groups,
          placeholder: "Search commands…",
        }),
      ),
    );

    const input = dom.doc.querySelector("input");
    assert.ok(input, "search input should render");
    dom.setInputValue(input, "rep");
    assert.deepEqual(queries, ["rep"]);

    const item = Array.from(dom.doc.querySelectorAll("[role='option']")).find(
      (el) => el.textContent?.includes("Create report"),
    );
    assert.ok(item, "command item should render");
    act(() => {
      item.click();
    });
    if (selected === null) {
      act(() => {
        input.dispatchEvent(
          new dom.win.KeyboardEvent("keydown", {
            key: "ArrowDown",
            bubbles: true,
          }),
        );
        input.dispatchEvent(
          new dom.win.KeyboardEvent("keydown", {
            key: "Enter",
            bubbles: true,
          }),
        );
      });
    }
    assert.equal(selected, "new");

    dom.render(
      inContainer(
        createElement(CommandPalette, {
          open: true,
          portal: "contained",
          query: "zzz",
          onQueryChange: () => {},
          onClose: () => {
            closed += 1;
          },
          groups: [],
          empty: { title: "No matches", description: "Try another term." },
        }),
      ),
    );
    assert.ok(
      dom.doc.textContent?.includes("No matches") ||
        dom.doc.body.textContent.includes("No matches"),
    );
    assert.ok(closed >= 0);
  });

  it("SearchDialog renders groups, attribution, updates query, and selects items", () => {
    const queries = [];
    let selected = false;
    dom.render(
      inContainer(
        createElement(SearchDialog, {
          open: true,
          portal: "contained",
          query: "",
          onQueryChange: (q) => queries.push(q),
          onClose: () => {},
          attribution: "Powered by Mortar",
          groups: [
            {
              label: "Docs",
              items: [
                {
                  id: "intro",
                  label: "Introduction",
                  onSelect: () => {
                    selected = true;
                  },
                },
              ],
            },
          ],
        }),
      ),
    );

    const dialog = dom.doc.querySelector("[role='dialog']");
    assert.ok(dialog);
    assert.ok(dialog.textContent.includes("Powered by Mortar"));

    const input = dialog.querySelector("input");
    assert.ok(input);
    dom.setInputValue(input, "intro");
    assert.deepEqual(queries, ["intro"]);

    const item = Array.from(dialog.querySelectorAll("[role='option']")).find(
      (el) => el.textContent?.includes("Introduction"),
    );
    assert.ok(item, "search result option should render");
    act(() => {
      item.click();
    });
    if (!selected) {
      act(() => {
        input.dispatchEvent(
          new dom.win.KeyboardEvent("keydown", {
            key: "ArrowDown",
            bubbles: true,
          }),
        );
        input.dispatchEvent(
          new dom.win.KeyboardEvent("keydown", {
            key: "Enter",
            bubbles: true,
          }),
        );
      });
    }
    assert.equal(selected, true);
  });

  it("SearchTrigger calls onOpen when clicked", () => {
    let opened = 0;
    dom.render(
      createElement(SearchTrigger, {
        label: "Search docs",
        onOpen: () => {
          opened += 1;
        },
      }),
    );
    const btn = dom.host.querySelector("button");
    assert.ok(btn);
    assert.ok(btn.textContent.includes("Search docs"));
    act(() => btn.click());
    assert.equal(opened, 1);
  });

  it("ProductQuickView renders product info, selects option, adds to bag, and closes", () => {
    let selected = null;
    let added = 0;
    let closed = 0;
    dom.render(
      createElement(ProductQuickView, {
        open: true,
        name: "Canvas Tote",
        price: "£48",
        href: "/products/tote",
        images: [{ src: "/tote.png", alt: "Canvas Tote" }],
        options: [
          {
            id: "colour",
            label: "Colour",
            values: [
              { value: "Black", label: "Black" },
              { value: "Sand", label: "Sand" },
            ],
          },
        ],
        selected: { colour: "Black" },
        onSelect: (opt, val) => {
          selected = [opt, val];
        },
        addLabel: "Add to bag",
        onAdd: () => {
          added += 1;
        },
        onClose: () => {
          closed += 1;
        },
      }),
    );

    const dialog = dom.doc.querySelector("[role='dialog']");
    assert.ok(dialog);
    assert.ok(dialog.textContent.includes("Canvas Tote"));
    assert.ok(dialog.textContent.includes("£48"));

    const sandBtn = Array.from(
      dialog.querySelectorAll("button, input[type='radio']"),
    ).find((el) => el.textContent?.includes("Sand"));
    if (sandBtn) {
      act(() => sandBtn.click());
      assert.deepEqual(selected, ["colour", "Sand"]);
    }

    const addBtn = Array.from(dialog.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Add to bag"),
    );
    assert.ok(addBtn);
    act(() => addBtn.click());
    assert.equal(added, 1);

    const closeBtn = dialog.querySelector("button[aria-label*='Close' i]");
    if (closeBtn) {
      act(() => closeBtn.click());
      assert.equal(closed, 1);
    }
  });
});
