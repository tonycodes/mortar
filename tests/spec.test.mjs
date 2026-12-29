import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  adaptKanbanSpecProps,
  createMortarSpecRegistry,
  evaluateVisibleWhen,
  mortarSpecRegistry,
  resolvePointer,
  resolveProps,
  SurfaceRenderer,
  validateSurfaceSpec,
} from "../dist/spec.js";
import { Badge, Button, Notice } from "../dist/index.js";

describe("@tonycodes-ui/mortar/spec", () => {
  it("resolves RFC 6901 JSON Pointers and $ref props", () => {
    const state = {
      summary: { open: 4, label: "All clear" },
      items: [{ title: "First" }, { title: "Second" }],
    };
    assert.equal(resolvePointer(state, "/summary/open"), 4);
    assert.equal(resolvePointer(state, "/items/1/title"), "Second");
    assert.equal(resolvePointer(state, "/missing/path"), undefined);

    const resolved = resolveProps(
      {
        children: { $ref: "/summary/label" },
        count: { $ref: "/summary/open" },
      },
      state,
    );
    assert.deepEqual(resolved, { children: "All clear", count: 4 });
  });

  it("validates valid specs and rejects unknown types, dangling children, cycles, and bad pointers", () => {
    const good = {
      surfaceId: "demo",
      root: "root",
      nodes: {
        root: { type: "Box", children: ["b1"] },
        b1: { type: "Badge", props: { children: { $ref: "/status" } } },
      },
    };
    assert.equal(validateSurfaceSpec(good, ["Box", "Badge"]).valid, true);

    const broken = {
      surfaceId: "bad",
      root: "a",
      nodes: {
        a: {
          type: "UnknownWidget",
          props: { x: { $ref: "no-leading-slash" } },
          children: ["b", "missing"],
        },
        b: { type: "Badge", children: ["a"] },
      },
    };
    const res = validateSurfaceSpec(broken, ["Badge"]);
    assert.equal(res.valid, false);
    const codes = new Set(res.errors.map((e) => e.code));
    assert.ok(codes.has("unknown_type"));
    assert.ok(codes.has("dangling_child"));
    assert.ok(codes.has("cycle"));
    assert.ok(codes.has("invalid_pointer"));
  });

  it("evaluates visibleWhen and renders Mortar primitives via SurfaceRenderer", () => {
    const state = {
      showAlert: true,
      alertTitle: "Deployment ready",
      tags: [{ name: "v1.0" }, { name: "canary" }],
    };
    assert.equal(
      evaluateVisibleWhen({ pointer: "/showAlert", truthy: true }, state),
      true,
    );

    const spec = {
      surfaceId: "release",
      root: "stack",
      nodes: {
        stack: { type: "Stack", children: ["notice", "tag", "btn"] },
        notice: {
          type: "Notice",
          visibleWhen: { pointer: "/showAlert", truthy: true },
          props: { title: { $ref: "/alertTitle" }, tone: "info" },
        },
        tag: {
          type: "Badge",
          repeat: { from: "/tags", as: "tag" },
          props: { children: { $ref: "/$tag/name" } },
        },
        btn: {
          type: "Button",
          props: {
            children: "Ship",
            action: { name: "release.ship", payload: { id: 1 } },
          },
        },
      },
    };

    const html = renderToStaticMarkup(
      createElement(SurfaceRenderer, {
        spec,
        state,
        registry: {
          Stack: ({ children }) => createElement("div", null, children),
          Notice,
          Badge,
          Button,
        },
      }),
    );
    assert.ok(html.includes("Deployment ready"));
    assert.ok(html.includes("v1.0"));
    assert.ok(html.includes("canary"));
    assert.ok(html.includes("Ship"));
  });

  it("renders a purely JSON-driven Kanban via default mortarSpecRegistry with streamed $ref columns", () => {
    const spec = {
      surfaceId: "agent-board",
      root: "board",
      nodes: {
        board: {
          type: "Kanban",
          props: {
            label: "Agent delivery board",
            fx: "subtle",
            columns: { $ref: "/board/columns" },
          },
        },
      },
    };
    assert.equal(
      validateSurfaceSpec(spec, Object.keys(mortarSpecRegistry)).valid,
      true,
    );

    const state = {
      board: {
        columns: [
          {
            id: "ready",
            title: "Ready",
            items: [
              {
                id: "pac-142",
                eyebrow: "PAC-142 · Pace SI",
                title: "Declarative Kanban spec",
                assignee: {
                  name: "Coder 1",
                  provider: "Anthropic",
                  model: "Claude Sonnet 4.6",
                  active: true,
                },
                selectAction: {
                  name: "ticket.open",
                  payload: { id: "pac-142" },
                },
                actions: [
                  {
                    label: "Claim",
                    action: {
                      name: "ticket.claim",
                      payload: { id: "pac-142" },
                    },
                  },
                ],
              },
            ],
          },
          {
            id: "done",
            title: "Done",
            tone: "success",
            collapsed: true,
            collapsedSummary: "1 delivered",
            toggleAction: { name: "column.toggle", payload: { id: "done" } },
            items: [{ id: "pac-100", title: "Shipped item" }],
          },
        ],
      },
    };

    const html = renderToStaticMarkup(
      createElement(SurfaceRenderer, { spec, state }),
    );
    assert.match(html, /data-m-component="Kanban"/);
    assert.match(html, /data-m-component="Avatar"/);
    assert.ok(html.includes("Declarative Kanban spec"));
    assert.ok(html.includes("Anthropic"));
    assert.ok(html.includes("Claude Sonnet 4.6"));
    assert.ok(html.includes("Claim"));
    assert.ok(html.includes("Show"));
    assert.ok(html.includes("1 delivered"));

    const dispatched = [];
    const adapted = adaptKanbanSpecProps(
      { label: "Board", columns: state.board.columns },
      (action) => dispatched.push(action),
    );
    adapted.columns[0].items[0].onSelect?.();
    adapted.columns[1].onToggleCollapsed?.();
    assert.deepEqual(dispatched, [
      { name: "ticket.open", payload: { id: "pac-142" } },
      { name: "column.toggle", payload: { id: "done" } },
    ]);

    const customReg = createMortarSpecRegistry({ Custom: Badge });
    assert.ok(customReg.Kanban);
    assert.equal(customReg.Custom, Badge);
  });
});
