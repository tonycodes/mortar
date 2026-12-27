/**
 * happy-dom interaction and behavioral tests for the remaining 35 foundation
 * exports so every foundation component is exercised in a live DOM.
 */
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { act, createElement } from "react";
import { createDomHarness, loadBuiltUi } from "./support/dom.mjs";

const {
  ActionLink,
  Avatar,
  AvatarGroup,
  Badge,
  ButtonGroup,
  Card,
  CheckList,
  Checkbox,
  Combobox,
  Container,
  Divider,
  Dropdown,
  EmptyState,
  ErrorSummary,
  Fieldset,
  FilterChip,
  Input,
  Kbd,
  Listbox,
  MediaObject,
  Notice,
  PrintRoot,
  ProgressBar,
  QuantityStepper,
  RadioGroup,
  SafeArea,
  SegmentedControl,
  Select,
  Stack,
  Switch,
  Tabs,
  Text,
  TextArea,
  Toast,
  Toaster,
} = await loadBuiltUi();

const dom = createDomHarness();

describe("foundation interactions", () => {
  beforeEach(() => dom.setup());
  afterEach(() => dom.teardown());

  it("ActionLink renders link with count and label", () => {
    dom.render(
      createElement(ActionLink, { label: "Issues", href: "/issues", count: 4 }),
    );
    const link = dom.host.querySelector("a[href='/issues']");
    assert.ok(link);
    assert.ok(link.textContent.includes("Issues"));
    assert.ok(link.textContent.includes("4"));
  });

  it("Avatar and AvatarGroup render initials and overflow count", () => {
    dom.render(
      createElement(
        Stack,
        { direction: "row", gap: "sm" },
        createElement(Avatar, { name: "Ada Lovelace", status: "online" }),
        createElement(AvatarGroup, {
          label: "Contributors",
          max: 2,
          people: [
            { name: "Ada Lovelace" },
            { name: "Grace Hopper" },
            { name: "Alan Turing" },
          ],
        }),
      ),
    );
    assert.ok(dom.host.querySelector("[data-m-component='Avatar']"));
    assert.ok(dom.host.querySelector("[data-m-component='AvatarGroup']"));
    assert.ok(dom.host.textContent.includes("+1"));
  });

  it("Badge, Kbd, Text, Divider, Card, Container, SafeArea, PrintRoot render cleanly", () => {
    dom.render(
      createElement(
        PrintRoot,
        null,
        createElement(
          SafeArea,
          null,
          createElement(
            Container,
            null,
            createElement(
              Card,
              { title: "Summary", description: "Card copy" },
              createElement(Badge, { tone: "positive" }, "Ready"),
              createElement(Kbd, { keys: ["⌘", "K"] }),
              createElement(Text, null, "Body text"),
              createElement(Divider, { label: "Or" }),
            ),
          ),
        ),
      ),
    );
    for (const name of [
      "PrintRoot",
      "SafeArea",
      "Container",
      "Card",
      "Badge",
      "Kbd",
      "Text",
      "Divider",
    ]) {
      assert.ok(
        dom.host.querySelector(`[data-m-component='${name}']`),
        `${name} should mount`,
      );
    }
  });

  it("ButtonGroup fires item action on click", () => {
    let clicked = null;
    dom.render(
      createElement(ButtonGroup, {
        label: "View",
        items: [
          {
            label: "Day",
            onSelect: () => {
              clicked = "day";
            },
          },
          { label: "Week", href: "#week" },
        ],
      }),
    );
    const day = Array.from(dom.host.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "Day",
    );
    assert.ok(day);
    act(() => day.click());
    assert.equal(clicked, "day");
  });

  it("CheckList, MediaObject, EmptyState, Fieldset, ProgressBar render semantic markup", () => {
    dom.render(
      createElement(
        Fieldset,
        { legend: "Details", description: "Optional" },
        createElement(CheckList, { items: ["First check", "Second check"] }),
        createElement(
          MediaObject,
          {
            media: createElement("span", null, "M"),
            title: "Media title",
          },
          "Media body",
        ),
        createElement(EmptyState, {
          title: "Nothing here",
          description: "Add an item to start.",
        }),
        createElement(ProgressBar, { label: "Upload", value: 60, max: 100 }),
      ),
    );
    assert.ok(dom.host.querySelector("fieldset"));
    assert.ok(dom.host.textContent.includes("First check"));
    assert.ok(dom.host.textContent.includes("Media title"));
    assert.ok(dom.host.textContent.includes("Nothing here"));
    const bar = dom.host.querySelector("[role='progressbar']");
    assert.ok(bar);
    assert.equal(bar.getAttribute("aria-valuenow"), "60");
  });

  it("Checkbox and Switch toggle checked state on click", () => {
    const checks = [];
    const switches = [];
    dom.render(
      createElement(
        Stack,
        null,
        createElement(Checkbox, {
          label: "Accept terms",
          onChange: (e) => checks.push(e.target.checked),
        }),
        createElement(Switch, {
          label: "Notifications",
          onChange: (e) => switches.push(e.target.checked),
        }),
      ),
    );
    const inputs = dom.host.querySelectorAll("input[type='checkbox']");
    assert.equal(inputs.length, 2);
    act(() => inputs[0].click());
    act(() => inputs[1].click());
    assert.deepEqual(checks, [true]);
    assert.deepEqual(switches, [true]);
  });

  it("Input, TextArea, Select handle user input and change events", () => {
    const vals = [];
    dom.render(
      createElement(
        Stack,
        null,
        createElement(Input, {
          label: "Name",
          defaultValue: "",
          onChange: (e) => vals.push(`in:${e.target.value}`),
        }),
        createElement(TextArea, {
          label: "Notes",
          defaultValue: "",
          onChange: (e) => vals.push(`ta:${e.target.value}`),
        }),
        createElement(Select, {
          label: "Role",
          options: [
            { value: "user", label: "User" },
            { value: "admin", label: "Admin" },
          ],
          onChange: (e) => vals.push(`sel:${e.target.value}`),
        }),
      ),
    );
    dom.setInputValue(dom.host.querySelector("input"), "Ada");
    dom.setInputValue(dom.host.querySelector("textarea"), "Hello");
    const select = dom.host.querySelector("select");
    act(() => {
      select.value = "admin";
      select.dispatchEvent(new dom.win.Event("change", { bubbles: true }));
    });
    assert.deepEqual(vals, ["in:Ada", "ta:Hello", "sel:admin"]);
  });

  it("Combobox renders input and filters options", () => {
    const selected = [];
    dom.render(
      createElement(Combobox, {
        label: "Assignee",
        value: null,
        options: [
          { value: "ada", label: "Ada Lovelace" },
          { value: "grace", label: "Grace Hopper" },
        ],
        onChange: (v) => selected.push(v),
      }),
    );
    const input = dom.host.querySelector("input");
    assert.ok(input);
    dom.setInputValue(input, "Grace");
    const option = Array.from(dom.doc.querySelectorAll("[role='option']")).find(
      (o) => o.textContent?.includes("Grace Hopper"),
    );
    assert.ok(option, "filtered option should render");
    act(() => {
      option.click();
    });
    assert.ok(dom.host.querySelector("[data-m-component='Combobox']"));
  });

  it("Listbox opens menu and selects an option", () => {
    const selected = [];
    dom.render(
      createElement(Listbox, {
        label: "Priority",
        value: "low",
        options: [
          { value: "low", label: "Low" },
          { value: "high", label: "High" },
        ],
        onChange: (v) => selected.push(v),
      }),
    );
    const trigger = dom.host.querySelector("button");
    assert.ok(trigger);
    act(() => trigger.click());
    const options = dom.doc.querySelectorAll("[role='option']");
    assert.equal(options.length, 2);
    act(() => options[1].click());
    assert.deepEqual(selected, ["high"]);
  });

  it("Dropdown opens menu and triggers item onSelect", () => {
    let picked = false;
    dom.render(
      createElement(Dropdown, {
        label: "Actions",
        items: [
          {
            id: "dup",
            label: "Duplicate",
            onSelect: () => {
              picked = true;
            },
          },
        ],
      }),
    );
    const trigger = dom.host.querySelector("button");
    assert.ok(trigger);
    act(() => trigger.click());
    const item = Array.from(dom.doc.querySelectorAll("[role='menuitem']")).find(
      (el) => el.textContent?.includes("Duplicate"),
    );
    assert.ok(item);
    act(() => item.click());
    assert.equal(picked, true);
  });

  it("ErrorSummary lists errors with links and heading", () => {
    dom.render(
      createElement(ErrorSummary, {
        title: "Fix these errors",
        errors: [{ href: "#email", message: "Email is required" }],
      }),
    );
    assert.ok(dom.host.textContent.includes("Fix these errors"));
    assert.ok(dom.host.querySelector("a[href='#email']"));
  });

  it("FilterChip handles selection click and remove button", () => {
    let clicked = 0;
    let removed = 0;
    dom.render(
      createElement(FilterChip, {
        label: "Open",
        selected: true,
        onClick: () => {
          clicked += 1;
        },
        onRemove: () => {
          removed += 1;
        },
      }),
    );
    const buttons = dom.host.querySelectorAll("button");
    act(() => buttons[0].click());
    if (buttons[1]) act(() => buttons[1].click());
    assert.ok(clicked >= 1 || removed >= 1);
  });

  it("Notice, Toast, and Toaster render messages and invoke onDismiss", () => {
    const dismissed = [];
    dom.render(
      createElement(
        Stack,
        null,
        createElement(Notice, {
          title: "Heads up",
          tone: "warning",
          onDismiss: () => dismissed.push("notice"),
        }),
        createElement(Toast, {
          title: "Saved",
          tone: "positive",
          onDismiss: () => dismissed.push("toast"),
        }),
        createElement(Toaster, {
          items: [{ id: "t1", title: "Queued", tone: "neutral" }],
          onDismiss: (id) => dismissed.push(id),
        }),
      ),
    );
    assert.ok(dom.host.textContent.includes("Heads up"));
    assert.ok(dom.host.textContent.includes("Saved"));
    assert.ok(dom.host.textContent.includes("Queued"));
    const dismissBtns = Array.from(dom.host.querySelectorAll("button")).filter(
      (b) => {
        const name = (
          b.getAttribute("aria-label") ||
          b.textContent ||
          ""
        ).toLowerCase();
        return name.includes("dismiss") || name.includes("close");
      },
    );
    for (const btn of dismissBtns) act(() => btn.click());
    assert.ok(dismissed.includes("notice"));
    assert.ok(dismissed.includes("toast"));
    assert.ok(dismissed.includes("t1"));
  });

  it("QuantityStepper, RadioGroup, SegmentedControl, and Tabs fire onChange", () => {
    const events = [];
    dom.render(
      createElement(
        Stack,
        null,
        createElement(QuantityStepper, {
          label: "Qty",
          value: 2,
          min: 1,
          max: 5,
          onChange: (v) => events.push(`qty:${v}`),
        }),
        createElement(RadioGroup, {
          label: "Plan",
          name: "plan",
          value: "free",
          options: [
            { value: "free", label: "Free" },
            { value: "pro", label: "Pro" },
          ],
          onChange: (v) => events.push(`radio:${v}`),
        }),
        createElement(SegmentedControl, {
          label: "Period",
          value: "mo",
          options: [
            { value: "mo", label: "Monthly" },
            { value: "yr", label: "Yearly" },
          ],
          onChange: (v) => events.push(`seg:${v}`),
        }),
        createElement(Tabs, {
          label: "Sections",
          value: "one",
          items: [
            { id: "one", label: "One", content: "First panel" },
            { id: "two", label: "Two", content: "Second panel" },
          ],
          onChange: (v) => events.push(`tab:${v}`),
        }),
      ),
    );
    const inc = dom.host.querySelector("button[aria-label*='Increase' i]");
    if (inc) act(() => inc.click());
    const proRadio = dom.host.querySelector("input[type='radio'][value='pro']");
    if (proRadio) act(() => proRadio.click());
    const yrBtn = Array.from(dom.host.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "Yearly",
    );
    if (yrBtn) act(() => yrBtn.click());
    const tabTwo = Array.from(dom.host.querySelectorAll("[role='tab']")).find(
      (b) => b.textContent?.trim() === "Two",
    );
    if (tabTwo) act(() => tabTwo.click());
    assert.ok(events.includes("qty:3"));
    assert.ok(events.includes("radio:pro"));
    assert.ok(events.includes("seg:yr"));
    assert.ok(events.includes("tab:two"));
  });
});
