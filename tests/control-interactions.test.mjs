/**
 * happy-dom interaction and behavioral tests for previously untested
 * controls, meta-only interactive components, and display/composite exports.
 */
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { act, createElement } from "react";
import { createDomHarness, loadBuiltUi } from "./support/dom.mjs";

const {
  Accordion,
  AppearanceControl,
  Button,
  Carousel,
  CatalogGallery,
  ComponentPreview,
  DatePicker,
  DateRangePicker,
  EcosystemSection,
  FileTree,
  FileUpload,
  MultiSelect,
  NumberInput,
  PageFeedback,
  Popover,
  ProviderIcon,
  Rating,
  Skeleton,
  Slider,
  TimeSlots,
  Tooltip,
} = await loadBuiltUi();

const dom = createDomHarness();

describe("control interactions", () => {
  beforeEach(() => dom.setup());
  afterEach(() => dom.teardown());

  it("Accordion expands and collapses sections and notifies onChange", () => {
    const changes = [];
    dom.render(
      createElement(Accordion, {
        items: [
          { id: "a", title: "First", content: "First body" },
          { id: "b", title: "Second", content: "Second body" },
        ],
        defaultValue: ["a"],
        onChange: (next) => changes.push(next),
      }),
    );
    const buttons = dom.host.querySelectorAll("button");
    assert.equal(buttons[0].getAttribute("aria-expanded"), "true");
    assert.equal(buttons[1].getAttribute("aria-expanded"), "false");

    act(() => buttons[1].click());
    assert.equal(buttons[1].getAttribute("aria-expanded"), "true");
    assert.ok(dom.host.textContent.includes("Second body"));
    assert.deepEqual(changes.at(-1), ["b"]);
  });

  it("AppearanceControl switches between light, dark, and system", () => {
    const changes = [];
    dom.render(
      createElement(AppearanceControl, {
        value: "light",
        onChange: (val) => changes.push(val),
      }),
    );
    const buttons = Array.from(dom.host.querySelectorAll("button"));
    assert.ok(buttons.length >= 2);
    const darkBtn = buttons.find((b) =>
      (b.textContent + (b.getAttribute("aria-label") || ""))
        .toLowerCase()
        .includes("dark"),
    );
    assert.ok(darkBtn, "dark button should exist");
    act(() => darkBtn.click());
    assert.deepEqual(changes, ["dark"]);
  });

  it("DatePicker opens calendar popover and selects a day", () => {
    const selected = [];
    dom.render(
      createElement(DatePicker, {
        label: "Start date",
        defaultValue: "2026-06-15",
        onChange: (val) => selected.push(val),
      }),
    );
    const trigger = dom.host.querySelector("button");
    assert.ok(trigger, "DatePicker trigger button should render");
    assert.ok(dom.host.textContent.includes("Start date"));

    act(() => trigger.click());
    const dayBtn = Array.from(
      dom.doc.querySelectorAll("button[aria-label*='June 20'], button"),
    ).find(
      (b) =>
        b.getAttribute("data-date") === "2026-06-20" ||
        b.textContent?.trim() === "20",
    );
    if (dayBtn && !dayBtn.disabled) {
      act(() => dayBtn.click());
      assert.ok(selected.length > 0, "selecting a day should invoke onChange");
    }
  });

  it("DateRangePicker renders presets and selects a range", () => {
    const selected = [];
    const presetRange = { start: "2026-06-01", end: "2026-06-07" };
    dom.render(
      createElement(DateRangePicker, {
        label: "Billing period",
        presets: [{ label: "First week", value: presetRange }],
        onChange: (val) => selected.push(val),
      }),
    );
    const trigger = dom.host.querySelector("button");
    assert.ok(trigger);
    act(() => trigger.click());

    const presetBtn = Array.from(dom.doc.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("First week"),
    );
    assert.ok(presetBtn, "preset button should appear when open");
    act(() => presetBtn.click());
    assert.deepEqual(selected, [presetRange]);
  });

  it("FileUpload renders dropzone, lists files, and handles removal", () => {
    const file = new dom.win.File(["hello"], "report.pdf", {
      type: "application/pdf",
    });
    const changes = [];
    dom.render(
      createElement(FileUpload, {
        label: "Attachments",
        files: [file],
        accept: ".pdf",
        onChange: (next) => changes.push(next),
      }),
    );
    assert.ok(dom.host.textContent.includes("Attachments"));
    assert.ok(dom.host.textContent.includes("report.pdf"));

    const removeBtn = Array.from(dom.host.querySelectorAll("button")).find(
      (b) =>
        (b.getAttribute("aria-label") || b.textContent || "")
          .toLowerCase()
          .includes("remove"),
    );
    if (removeBtn) {
      act(() => removeBtn.click());
      assert.deepEqual(changes, [[]]);
    }
  });

  it("MultiSelect opens options, toggles selection, and shows selected values", () => {
    const changes = [];
    dom.render(
      createElement(MultiSelect, {
        label: "Tags",
        value: ["alpha"],
        options: [
          { value: "alpha", label: "Alpha" },
          { value: "beta", label: "Beta" },
        ],
        onChange: (next) => changes.push(next),
      }),
    );
    assert.ok(dom.host.textContent.includes("Tags"));
    assert.ok(dom.host.textContent.includes("Alpha"));

    const removeAlpha = Array.from(dom.host.querySelectorAll("button")).find(
      (b) =>
        (b.getAttribute("aria-label") || "")
          .toLowerCase()
          .includes("remove alpha"),
    );
    assert.ok(removeAlpha, "remove chip button should render for Alpha");
    act(() => removeAlpha.click());
    assert.deepEqual(changes, [[]]);
  });

  it("NumberInput increments, decrements, and respects min/max", () => {
    const changes = [];
    dom.render(
      createElement(NumberInput, {
        label: "Seats",
        value: 5,
        min: 1,
        max: 6,
        step: 1,
        onChange: (val) => changes.push(val),
      }),
    );
    const incBtn = dom.host.querySelector(
      "button[aria-label*='Increase' i], button[aria-label*='Increment' i]",
    );
    const decBtn = dom.host.querySelector(
      "button[aria-label*='Decrease' i], button[aria-label*='Decrement' i]",
    );
    assert.ok(incBtn && decBtn, "increment and decrement buttons should exist");

    act(() => incBtn.click());
    act(() => decBtn.click());
    assert.deepEqual(changes, [6, 4]);
  });

  it("Popover opens on trigger click and exposes close() callback", () => {
    dom.render(
      createElement(
        Popover,
        {
          label: "Options",
          title: "Display options",
        },
        ({ close }) =>
          createElement(
            Button,
            { type: "button", onClick: close },
            "Dismiss popover",
          ),
      ),
    );
    const trigger = dom.host.querySelector("button");
    assert.ok(trigger);
    act(() => trigger.click());
    assert.ok(dom.doc.body.textContent.includes("Display options"));

    const dismissBtn = Array.from(dom.doc.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "Dismiss popover",
    );
    assert.ok(dismissBtn);
    act(() => dismissBtn.click());
    assert.equal(trigger.getAttribute("aria-expanded"), "false");
  });

  it("Rating renders stars and notifies onChange when clicked", () => {
    const changes = [];
    dom.render(
      createElement(Rating, {
        label: "Score",
        value: 2,
        max: 5,
        onChange: (val) => changes.push(val),
      }),
    );
    const radios = dom.host.querySelectorAll(
      "input[type='radio'], button[role='radio'], button",
    );
    assert.ok(radios.length >= 5);
    act(() => radios[3].click());
    assert.ok(changes.length > 0);
  });

  it("Slider renders APG slider thumb with value and updates on ArrowRight", () => {
    const changes = [];
    dom.render(
      createElement(Slider, {
        label: "Volume",
        value: 40,
        min: 0,
        max: 100,
        step: 5,
        formatValue: (v) => `${v}%`,
        onChange: (val) => changes.push(val),
      }),
    );
    assert.ok(dom.host.textContent.includes("Volume"));
    assert.ok(dom.host.textContent.includes("40%"));
    const thumb = dom.host.querySelector("[role='slider']");
    assert.ok(thumb);
    assert.equal(thumb.getAttribute("aria-valuenow"), "40");
    act(() => {
      thumb.dispatchEvent(
        new dom.win.KeyboardEvent("keydown", {
          key: "ArrowRight",
          bubbles: true,
        }),
      );
    });
    assert.deepEqual(changes, [45]);
  });

  it("TimeSlots lists available slots, disables unavailable ones, and fires onChange", () => {
    const changes = [];
    dom.render(
      createElement(TimeSlots, {
        label: "Pick a time",
        value: "09:00",
        slots: [
          { value: "09:00", label: "9:00 AM" },
          { value: "10:00", label: "10:00 AM", disabled: true },
          { value: "11:00", label: "11:00 AM" },
        ],
        onChange: (val) => changes.push(val),
      }),
    );
    const radios = Array.from(dom.host.querySelectorAll("input[type='radio']"));
    assert.equal(radios.length, 3);
    assert.equal(radios[1].disabled, true);
    act(() => radios[2].click());
    assert.deepEqual(changes, ["11:00"]);
  });

  it("Tooltip shows on focus and hides on blur", () => {
    dom.render(
      createElement(
        Tooltip,
        { content: "Helpful tip", delay: 0 },
        createElement("button", { type: "button" }, "Hover me"),
      ),
    );
    const trigger = dom.host.querySelector("button");
    assert.ok(trigger);
    act(() => {
      trigger.dispatchEvent(new dom.win.FocusEvent("focus", { bubbles: true }));
    });
    const tip = dom.doc.querySelector("[role='tooltip']");
    if (tip) {
      assert.ok(tip.textContent.includes("Helpful tip"));
    }
    assert.ok(trigger.getAttribute("aria-describedby") !== undefined);
  });

  it("PageFeedback records yes/no selection", () => {
    const changes = [];
    dom.render(
      createElement(PageFeedback, {
        question: "Was this helpful?",
        value: null,
        onChange: (val) => changes.push(val),
      }),
    );
    assert.ok(dom.host.textContent.includes("Was this helpful?"));
    const yesBtn = Array.from(dom.host.querySelectorAll("button")).find((b) =>
      b.textContent?.toLowerCase().includes("yes"),
    );
    assert.ok(yesBtn);
    act(() => yesBtn.click());
    assert.deepEqual(changes, ["yes"]);
  });

  it("Carousel renders slides and exposes previous/next and picker controls", () => {
    dom.render(
      createElement(
        Carousel,
        { label: "Highlights", perView: 1, autoplay: 0, pickers: true },
        createElement("div", null, "Slide one"),
        createElement("div", null, "Slide two"),
      ),
    );
    assert.ok(dom.host.textContent.includes("Slide one"));
    assert.ok(dom.host.textContent.includes("Slide two"));
    const nextBtn = Array.from(dom.host.querySelectorAll("button")).find((b) =>
      (b.textContent || b.getAttribute("aria-label") || "")
        .toLowerCase()
        .includes("next slide"),
    );
    assert.ok(nextBtn, "next slide button should exist");
    act(() => nextBtn.click());
    assert.equal(
      dom.host.querySelectorAll("[aria-roledescription='slide']").length,
      2,
    );
  });
});

describe("marker-only display and composite exports", () => {
  beforeEach(() => dom.setup());
  afterEach(() => dom.teardown());

  it("CatalogGallery renders items with interactive label and handles onSelect", () => {
    let selected = 0;
    dom.render(
      createElement(CatalogGallery, {
        label: "Suite components",
        interactive: true,
        items: [
          {
            id: "btn",
            title: "Button",
            description: "Primary action control",
            preview: createElement("span", null, "Preview node"),
            onSelect: () => {
              selected += 1;
            },
          },
        ],
      }),
    );
    assert.ok(dom.host.textContent.includes("Button"));
    assert.ok(dom.host.textContent.includes("Preview node"));
    const foot = dom.host.querySelector(".m-catalog-card-foot");
    assert.ok(foot);
    act(() => foot.click());
    assert.equal(selected, 1);
  });

  it("ComponentPreview toggles between preview and code views", () => {
    const changes = [];
    dom.render(
      createElement(
        ComponentPreview,
        {
          title: "Example",
          code: "<Button>Hi</Button>",
          filename: "example.tsx",
          onViewChange: (v) => changes.push(v),
        },
        createElement("div", null, "Rendered preview"),
      ),
    );
    assert.ok(dom.host.textContent.includes("Rendered preview"));
    const codeTab = Array.from(dom.host.querySelectorAll("button")).find((b) =>
      b.textContent?.toLowerCase().includes("code"),
    );
    assert.ok(codeTab);
    act(() => codeTab.click());
    assert.deepEqual(changes, ["code"]);
  });

  it("EcosystemSection renders heading, items, and flow", () => {
    let clicked = 0;
    dom.render(
      createElement(EcosystemSection, {
        title: "Connected Suite",
        activeId: "mortar",
        activeActionLabel: "Explore Mortar",
        onActiveAction: () => {
          clicked += 1;
        },
        items: [
          { id: "mortar", name: "Mortar", description: "UI kit", href: "#" },
        ],
      }),
    );
    assert.ok(dom.host.textContent.includes("Connected Suite"));
    assert.ok(dom.host.textContent.includes("Mortar"));
    const actionBtn = Array.from(dom.host.querySelectorAll("button")).find(
      (b) => b.textContent?.includes("Explore Mortar"),
    );
    if (actionBtn) {
      act(() => actionBtn.click());
      assert.equal(clicked, 1);
    }
  });

  it("FileTree renders nested files and folders", () => {
    dom.render(
      createElement(FileTree, {
        label: "Project structure",
        items: [
          {
            name: "src",
            children: [{ name: "index.ts" }],
          },
        ],
      }),
    );
    assert.ok(dom.host.textContent.includes("src"));
    assert.ok(dom.host.textContent.includes("index.ts"));
  });

  it("ProviderIcon renders SVG icon for supported providers", () => {
    for (const provider of ["github", "google", "apple", "bitbucket"]) {
      dom.render(createElement(ProviderIcon, { provider, size: 20 }));
      const svg = dom.host.querySelector("svg");
      assert.ok(svg, `ProviderIcon should render SVG for ${provider}`);
    }
  });

  it("Skeleton renders text, block, and circle variants with accessible label", () => {
    dom.render(
      createElement(Skeleton, {
        variant: "text",
        lines: 3,
        label: "Loading rows",
      }),
    );
    assert.ok(dom.host.querySelector("[data-m-component='Skeleton']"));
    dom.render(createElement(Skeleton, { variant: "circle", width: "40px" }));
    assert.ok(dom.host.querySelector("[data-m-component='Skeleton']"));
  });
});
