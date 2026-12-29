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

    // Without onAction: no dead select buttons, toggle buttons or action containers render.
    const readOnlyHtml = renderToStaticMarkup(
      createElement(SurfaceRenderer, { spec, state }),
    );
    assert.match(readOnlyHtml, /data-m-component="Kanban"/);
    assert.match(readOnlyHtml, /data-m-component="Avatar"/);
    assert.ok(readOnlyHtml.includes("Declarative Kanban spec"));
    assert.ok(readOnlyHtml.includes("Anthropic"));
    assert.ok(readOnlyHtml.includes("Claude Sonnet 4.6"));
    assert.ok(readOnlyHtml.includes("1 delivered"));
    assert.doesNotMatch(readOnlyHtml, /<button[^>]*m-kanban-title/);
    assert.doesNotMatch(readOnlyHtml, /m-kanban-toggle/);
    assert.doesNotMatch(readOnlyHtml, /m-kanban-actions/);

    // With onAction: interactive buttons render, while an empty actions array omits the container.
    const withEmptyActionsState = {
      board: {
        columns: [
          {
            ...state.board.columns[0],
            items: [
              state.board.columns[0].items[0],
              { id: "pac-143", title: "Empty actions item", actions: [] },
            ],
          },
          state.board.columns[1],
        ],
      },
    };
    const interactiveHtml = renderToStaticMarkup(
      createElement(SurfaceRenderer, {
        spec,
        state: withEmptyActionsState,
        onAction: () => {},
      }),
    );
    assert.match(interactiveHtml, /<button[^>]*m-kanban-title/);
    assert.ok(interactiveHtml.includes("Claim"));
    assert.ok(interactiveHtml.includes("Show"));
    assert.equal(
      interactiveHtml.match(/class="m-kanban-actions"/g)?.length,
      1,
      "empty actions array does not render an empty container",
    );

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

    const readOnlyAdapted = adaptKanbanSpecProps({
      label: "Board",
      columns: state.board.columns,
    });
    assert.equal(readOnlyAdapted.columns[0].items[0].onSelect, undefined);
    assert.equal(readOnlyAdapted.columns[0].items[0].actions, undefined);
    assert.equal(readOnlyAdapted.columns[1].onToggleCollapsed, undefined);

    const customReg = createMortarSpecRegistry({ Custom: Badge });
    assert.ok(customReg.Kanban);
    assert.equal(customReg.Custom, Badge);
  });
});
