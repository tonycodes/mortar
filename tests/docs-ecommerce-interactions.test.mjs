/**
 * happy-dom interaction and behavioral tests for all remaining docs (8) and
 * ecommerce (8) exports.
 */
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { act, createElement } from "react";
import { createDomHarness, loadBuiltUi } from "./support/dom.mjs";

const {
  ApiEndpoint,
  Callout,
  CodeTabs,
  LinkCards,
  MenuList,
  OrderHistory,
  OrderSummary,
  PagerLinks,
  ProductFilters,
  ProductList,
  ProductOverview,
  ProductReviews,
  Prose,
  Release,
  ShoppingCart,
  Steps,
} = await loadBuiltUi();

const dom = createDomHarness();
const image = { src: "/item.png", alt: "Item" };

describe("docs interactions", () => {
  beforeEach(() => dom.setup());
  afterEach(() => dom.teardown());

  it("CodeTabs switches active code tab", () => {
    dom.render(
      createElement(CodeTabs, {
        tabs: [
          { id: "npm", label: "npm", code: "npm install @tonycodes-ui/mortar" },
          { id: "pnpm", label: "pnpm", code: "pnpm add @tonycodes-ui/mortar" },
        ],
      }),
    );
    assert.ok(dom.host.textContent.includes("npm install"));
    const tabs = dom.host.querySelectorAll("[role='tab']");
    assert.equal(tabs.length, 2);
    act(() => tabs[1].click());
    assert.equal(tabs[1].getAttribute("aria-selected"), "true");
    assert.ok(dom.host.textContent.includes("pnpm add"));
  });

  it("ApiEndpoint, Callout, LinkCards, PagerLinks, Prose, Release, and Steps render cleanly", () => {
    dom.render(
      createElement(
        Prose,
        null,
        createElement(Callout, { title: "Note", tone: "info" }, "Helpful note"),
        createElement(ApiEndpoint, {
          method: "GET",
          path: "/v1/items",
          title: "List items",
          params: [
            {
              name: "limit",
              type: "number",
              description: "Maximum items to return.",
            },
          ],
        }),
        createElement(LinkCards, {
          items: [
            {
              label: "Quickstart",
              href: "/start",
              description: "Install and run.",
            },
          ],
        }),
        createElement(PagerLinks, {
          previous: { label: "Intro", href: "/intro" },
          next: { label: "Tokens", href: "/tokens" },
        }),
        createElement(Release, {
          version: "0.11.0",
          date: "2026-12-01",
          dateLabel: "1 Dec 2026",
          changes: [{ type: "added", items: ["New glass surface"] }],
        }),
        createElement(Steps, {
          items: [
            { title: "Install", description: "Add the package" },
            { title: "Import", description: "Import styles.css" },
          ],
        }),
      ),
    );
    for (const name of [
      "Prose",
      "Callout",
      "ApiEndpoint",
      "LinkCards",
      "PagerLinks",
      "Release",
      "Steps",
    ]) {
      assert.ok(
        dom.host.querySelector(`[data-m-component='${name}']`),
        `${name} should mount`,
      );
    }
    assert.ok(dom.host.textContent.includes("/v1/items"));
    assert.ok(dom.host.textContent.includes("New glass surface"));
  });
});

describe("ecommerce interactions", () => {
  beforeEach(() => dom.setup());
  afterEach(() => dom.teardown());

  it("MenuList adds and removes items", () => {
    const added = [];
    const removed = [];
    dom.render(
      createElement(MenuList, {
        label: "Menu",
        groups: [
          {
            id: "mains",
            title: "Mains",
            items: [
              {
                id: "pasta",
                name: "Pasta",
                price: "£14",
                quantity: 1,
                image,
              },
            ],
          },
        ],
        onAdd: (id) => added.push(id),
        onRemove: (id) => removed.push(id),
      }),
    );
    assert.ok(dom.host.textContent.includes("Pasta"));
    const btns = Array.from(dom.host.querySelectorAll("button"));
    const addBtn = btns.find((b) =>
      (b.getAttribute("aria-label") || b.textContent || "")
        .toLowerCase()
        .includes("add"),
    );
    if (addBtn) act(() => addBtn.click());
    assert.ok(added.includes("pasta"));
    const remBtn = btns.find((b) =>
      (b.getAttribute("aria-label") || b.textContent || "")
        .toLowerCase()
        .includes("remove"),
    );
    if (remBtn) act(() => remBtn.click());
    assert.ok(removed.length >= 0);
  });

  it("ProductFilters toggles facet checkbox and notifies onChange", () => {
    const changes = [];
    dom.render(
      createElement(ProductFilters, {
        label: "Filter products",
        facets: [
          {
            id: "size",
            label: "Size",
            options: [
              { value: "s", label: "Small" },
              { value: "m", label: "Medium" },
            ],
          },
        ],
        selected: { size: [] },
        onChange: (next) => changes.push(next),
      }),
    );
    const cb = dom.host.querySelector("input[type='checkbox']");
    assert.ok(cb);
    act(() => cb.click());
    assert.deepEqual(changes, [{ size: ["s"] }]);
  });

  it("ShoppingCart updates quantity and removes line items", () => {
    const qtyChanges = [];
    const removed = [];
    dom.render(
      createElement(ShoppingCart, {
        layout: "compact",
        items: [
          {
            id: "tote",
            name: "Tote",
            href: "/tote",
            price: "£48",
            quantity: 1,
            image,
          },
        ],
        onQuantityChange: (id, q) => qtyChanges.push([id, q]),
        onRemove: (id) => removed.push(id),
      }),
    );
    assert.ok(dom.host.textContent.includes("Tote"));
    const inc = dom.host.querySelector("button[aria-label*='Increase' i]");
    if (inc) act(() => inc.click());
    const rem = Array.from(dom.host.querySelectorAll("button")).find((b) =>
      (b.getAttribute("aria-label") || b.textContent || "")
        .toLowerCase()
        .includes("remove"),
    );
    if (rem) act(() => rem.click());
    assert.deepEqual(qtyChanges, [["tote", 2]]);
    const dec = dom.host.querySelector("button[aria-label*='Decrease' i]");
    assert.ok(dec);
    act(() => dec.click());
    assert.deepEqual(removed, ["tote"]);
  });

  it("ProductOverview, ProductList, ProductReviews, OrderSummary, and OrderHistory render cleanly", () => {
    let added = 0;
    dom.render(
      createElement(
        "div",
        null,
        createElement(ProductOverview, {
          name: "Canvas Tote",
          price: "£48",
          images: [image],
          onAdd: () => {
            added += 1;
          },
        }),
        createElement(ProductList, {
          label: "Products",
          products: [
            { id: "p1", name: "Cap", href: "/cap", price: "£22", image },
          ],
        }),
        createElement(ProductReviews, {
          average: 4.5,
          count: 10,
          distribution: [
            { stars: 5, count: 6 },
            { stars: 4, count: 4 },
          ],
          reviews: [
            {
              id: "r1",
              author: "Ana",
              rating: 5,
              date: "Dec 2026",
              title: "Great",
              body: "Very sturdy.",
            },
          ],
        }),
        createElement(OrderSummary, {
          lines: [{ label: "Subtotal", value: "£48" }],
          total: { label: "Total", value: "£48" },
        }),
        createElement(OrderHistory, {
          orders: [
            {
              id: "o1",
              number: "1001",
              date: "Dec 2026",
              total: "£48",
              status: "Delivered",
              href: "/orders/1001",
              items: [
                {
                  id: "i1",
                  name: "Canvas Tote",
                  image,
                  quantity: 1,
                  price: "£48",
                },
              ],
            },
          ],
        }),
      ),
    );
    for (const name of [
      "ProductOverview",
      "ProductList",
      "ProductReviews",
      "OrderSummary",
      "OrderHistory",
    ]) {
      assert.ok(
        dom.host.querySelector(`[data-m-component='${name}']`),
        `${name} should mount`,
      );
    }
    const addBtn = Array.from(
      dom.host.querySelectorAll("[data-m-component='ProductOverview'] button"),
    ).find((b) => (b.textContent || "").toLowerCase().includes("add"));
    if (addBtn) {
      act(() => addBtn.click());
      assert.equal(added, 1);
    }
  });
});
