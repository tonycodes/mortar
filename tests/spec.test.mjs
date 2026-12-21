import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  evaluateVisibleWhen,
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
});
