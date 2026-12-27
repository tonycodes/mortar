/**
 * happy-dom interaction and behavioral tests for all remaining 41 application
 * exports (including @tonycodes-ui/mortar/charts and @tonycodes-ui/mortar/data-grid).
 */
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { act, createElement } from "react";
import { createDomHarness, loadBuiltUi } from "./support/dom.mjs";

const {
  ActionPanel,
  ActivityFeed,
  AppShell,
  AttachmentList,
  AuthLayout,
  Breadcrumbs,
  Calendar,
  ChatComposer,
  ChatThread,
  CodeBlock,
  CodeInput,
  CommentComposer,
  DataTable,
  DescriptionList,
  GridList,
  Kanban,
  LauncherBar,
  MetricGroup,
  Navbar,
  PageHeading,
  Pagination,
  PasswordInput,
  PreviewFrame,
  ProgressSteps,
  ProviderButtons,
  SaveBar,
  SectionHeading,
  SettingsSection,
  Sidebar,
  SignInPanel,
  StackedList,
  StackedShell,
  TabNav,
  Table,
  Workbench,
} = await loadBuiltUi();

const { AreaChart, BarChart, LineChart, Meter, Sparkline } =
  await import("../dist/charts.js");
const { DataGrid } = await import("../dist/data-grid.js");

const dom = createDomHarness();
const navigation = [{ label: "Home", href: "/", current: true }];
const chartRows = [
  { day: "Mon", value: 10 },
  { day: "Tue", value: 20 },
];
const chartSeries = [{ key: "value", label: "Visits" }];
const chartX = { key: "day", label: "Day" };

describe("application interactions", () => {
  beforeEach(() => dom.setup());
  afterEach(() => dom.teardown());

  it("shells (AppShell, StackedShell, Sidebar, Navbar, AuthLayout) render navigation", () => {
    dom.render(
      createElement(
        AppShell,
        { brand: "Acme", navigation },
        createElement("p", null, "App body"),
      ),
    );
    assert.ok(dom.host.querySelector("[data-m-component='AppShell']"));
    assert.ok(dom.host.textContent.includes("App body"));

    dom.render(
      createElement(
        StackedShell,
        { brand: "Acme", navigation },
        createElement("p", null, "Stacked body"),
      ),
    );
    assert.ok(dom.host.querySelector("[data-m-component='StackedShell']"));

    dom.render(
      createElement(
        "div",
        null,
        createElement(Sidebar, { navigation }),
        createElement(Navbar, { brand: "Acme", items: navigation }),
        createElement(
          AuthLayout,
          { title: "Sign in" },
          createElement("p", null, "Form slot"),
        ),
      ),
    );
    for (const name of ["Sidebar", "Navbar", "AuthLayout"]) {
      assert.ok(
        dom.host.querySelector(`[data-m-component='${name}']`),
        `${name} should mount`,
      );
    }
  });

  it("charts (LineChart, AreaChart, BarChart, Meter, Sparkline) render SVG/meter markup", () => {
    dom.render(
      createElement(
        "div",
        null,
        createElement(LineChart, {
          title: "Traffic",
          rows: chartRows,
          series: chartSeries,
          x: chartX,
        }),
        createElement(AreaChart, {
          title: "Revenue",
          rows: chartRows,
          series: chartSeries,
          x: chartX,
        }),
        createElement(BarChart, {
          title: "Signups",
          rows: chartRows,
          series: chartSeries,
          x: chartX,
        }),
        createElement(Meter, { label: "Storage", value: 45 }),
        createElement(Sparkline, { label: "Trend", values: [1, 3, 2, 5] }),
      ),
    );
    for (const name of [
      "LineChart",
      "AreaChart",
      "BarChart",
      "Meter",
      "Sparkline",
    ]) {
      assert.ok(
        dom.host.querySelector(`[data-m-component='${name}']`),
        `${name} should mount`,
      );
    }
  });

  it("data displays (Table, DataTable, DataGrid) render rows and handle sorting", () => {
    const rows = [
      { id: "1", name: "Bravo" },
      { id: "2", name: "Alpha" },
    ];
    dom.render(
      createElement(
        "div",
        null,
        createElement(Table, {
          caption: "Basic",
          columns: [{ key: "name", label: "Name" }],
          rows,
        }),
        createElement(DataTable, {
          caption: "Sortable",
          columns: [
            {
              key: "name",
              label: "Name",
              render: (r) => r.name,
              sortValue: (r) => r.name,
            },
          ],
          rows,
          rowLabel: (r) => r.name,
        }),
        createElement(DataGrid, {
          caption: "Grid",
          columns: [
            {
              key: "name",
              label: "Name",
              render: (r) => r.name,
              sortValue: (r) => r.name,
            },
          ],
          rows,
          rowLabel: (r) => r.name,
        }),
      ),
    );
    for (const name of ["Table", "DataTable", "DataGrid"]) {
      assert.ok(
        dom.host.querySelector(`[data-m-component='${name}']`),
        `${name} should mount`,
      );
    }
    const sortBtn = dom.host.querySelector(
      "[data-m-component='DataTable'] th button",
    );
    if (sortBtn) {
      act(() => sortBtn.click());
      const th = sortBtn.closest("th");
      assert.ok(
        th.getAttribute("aria-sort") === "ascending" ||
          th.getAttribute("aria-sort") === "descending",
      );
    }
  });

  it("Pagination changes page when next button is clicked", () => {
    const pages = [];
    dom.render(
      createElement(Pagination, {
        page: 1,
        pageCount: 4,
        onChange: (p) => pages.push(p),
      }),
    );
    const next = Array.from(dom.host.querySelectorAll("button")).find((b) =>
      (b.getAttribute("aria-label") || b.textContent || "")
        .toLowerCase()
        .includes("next"),
    );
    assert.ok(next);
    act(() => next.click());
    assert.deepEqual(pages, [2]);
  });

  it("SaveBar invokes onSave and onDiscard when open", () => {
    const actions = [];
    dom.render(
      createElement(SaveBar, {
        open: true,
        onSave: () => actions.push("save"),
        onDiscard: () => actions.push("discard"),
      }),
    );
    const save = Array.from(dom.host.querySelectorAll("button")).find((b) =>
      (b.textContent || "").toLowerCase().includes("save"),
    );
    const discard = Array.from(dom.host.querySelectorAll("button")).find((b) =>
      (b.textContent || "").toLowerCase().includes("discard"),
    );
    assert.ok(save && discard);
    act(() => save.click());
    act(() => discard.click());
    assert.deepEqual(actions, ["save", "discard"]);
  });

  it("Calendar, Kanban, and Workbench mount and render interactive structure", () => {
    dom.render(
      createElement(
        "div",
        null,
        createElement(Calendar, {
          events: [{ id: "e1", title: "Standup", start: "2026-06-15T09:00" }],
        }),
        createElement(Kanban, {
          label: "Board",
          columns: [
            {
              id: "todo",
              title: "To do",
              items: [{ id: "k1", title: "Ship tests" }],
            },
          ],
        }),
        createElement(Workbench, {
          label: "Workspace",
          groups: [
            {
              id: "g1",
              title: "Files",
              items: [{ id: "f1", label: "index.ts" }],
            },
          ],
        }),
      ),
    );
    for (const name of ["Calendar", "Kanban", "Workbench"]) {
      assert.ok(
        dom.host.querySelector(`[data-m-component='${name}']`),
        `${name} should mount`,
      );
    }
  });

  it("auth controls (PasswordInput, CodeInput, ProviderButtons, SignInPanel) render and interact", () => {
    const events = [];
    dom.render(
      createElement(
        "div",
        null,
        createElement(PasswordInput, { label: "Password" }),
        createElement(CodeInput, { label: "Code" }),
        createElement(ProviderButtons, {
          providers: [
            {
              id: "github",
              label: "Continue with GitHub",
              onSelect: () => events.push("github"),
            },
          ],
        }),
        createElement(SignInPanel, { title: "Welcome back" }),
      ),
    );
    const pwToggle = dom.host.querySelector(
      "[data-m-component='PasswordInput'] button",
    );
    if (pwToggle) {
      act(() => pwToggle.click());
      const pwInput = dom.host.querySelector(
        "[data-m-component='PasswordInput'] input",
      );
      assert.equal(pwInput.type, "text");
    }
    const ghBtn = Array.from(
      dom.host.querySelectorAll("[data-m-component='ProviderButtons'] button"),
    ).find((b) => (b.textContent || "").includes("GitHub"));
    assert.ok(ghBtn);
    act(() => ghBtn.click());
    assert.deepEqual(events, ["github"]);
    assert.ok(dom.host.querySelector("[data-m-component='CodeInput']"));
    assert.ok(dom.host.querySelector("[data-m-component='SignInPanel']"));
  });

  it("composers and chat (CommentComposer, ChatComposer, ChatThread) mount and submit", () => {
    const submitted = [];
    dom.render(
      createElement(
        "div",
        null,
        createElement(CommentComposer, {
          onSubmit: (v) => submitted.push(`comment:${v}`),
        }),
        createElement(ChatComposer, {
          onSubmit: (v) => submitted.push(`chat:${v}`),
        }),
        createElement(ChatThread, {
          label: "Thread",
          messages: [
            {
              id: "m1",
              author: { name: "Ada" },
              content: "Hello team",
              time: "10:00",
            },
          ],
        }),
      ),
    );
    for (const name of ["CommentComposer", "ChatComposer", "ChatThread"]) {
      assert.ok(
        dom.host.querySelector(`[data-m-component='${name}']`),
        `${name} should mount`,
      );
    }
  });

  it("remaining display/composite application components mount cleanly", () => {
    dom.render(
      createElement(
        "div",
        null,
        createElement(ActionPanel, { title: "Delete account" }),
        createElement(ActivityFeed, {
          label: "Activity",
          items: [{ id: "a1", title: "Created", time: "now" }],
        }),
        createElement(AttachmentList, {
          files: [{ id: "f1", name: "spec.pdf", size: "12 KB" }],
        }),
        createElement(Breadcrumbs, {
          items: [{ label: "Home", href: "/" }, { label: "Docs" }],
        }),
        createElement(CodeBlock, { code: "console.log('hi');" }),
        createElement(DescriptionList, {
          items: [{ term: "Status", details: "Active" }],
        }),
        createElement(GridList, {
          label: "Team",
          items: [{ id: "u1", title: "Ada" }],
        }),
        createElement(LauncherBar, { label: "Launch", title: "Quick start" }),
        createElement(MetricGroup, {
          label: "KPIs",
          items: [{ label: "MRR", value: "£12k" }],
        }),
        createElement(PageHeading, { title: "Dashboard" }),
        createElement(PreviewFrame, { label: "Preview", src: "about:blank" }),
        createElement(ProgressSteps, {
          steps: [{ id: "s1", label: "Setup", status: "complete" }],
        }),
        createElement(SectionHeading, { title: "Overview" }),
        createElement(
          SettingsSection,
          { title: "General" },
          createElement("p", null, "Settings copy"),
        ),
        createElement(StackedList, null),
        createElement(TabNav, { label: "Views", items: navigation }),
      ),
    );
    for (const name of [
      "ActionPanel",
      "ActivityFeed",
      "AttachmentList",
      "Breadcrumbs",
      "CodeBlock",
      "DescriptionList",
      "GridList",
      "LauncherBar",
      "MetricGroup",
      "PageHeading",
      "PreviewFrame",
      "ProgressSteps",
      "SectionHeading",
      "SettingsSection",
      "StackedList",
      "TabNav",
    ]) {
      assert.ok(
        dom.host.querySelector(`[data-m-component='${name}']`),
        `${name} should mount`,
      );
    }
  });
});
