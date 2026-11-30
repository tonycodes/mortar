import { test, expect } from "@playwright/test";
import { accessibility } from "../support/preview.mjs";

// Lucide icons, passed with no props, follow each slot's icon size and colour
// and line up with the slot (playground/lucide-icons.tsx). Lucide renders
// width="24" height="24", so a slot that does not size its svg shows 24px
// instead of its --m-icon-size (EmptyState's is 24px too).
const FIXTURE = "/?fixture=lucide-icons";

async function open(page, theme) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${FIXTURE}&theme=${theme}`);
  await expect(
    page.getByRole("heading", { name: "Lucide icons in Mortar slots" }),
  ).toBeVisible();
  return errors;
}

/** Size, colour and centre offsets of an svg against an element around it. */
const measure = (svg, against) =>
  svg.evaluate((el, selector) => {
    const box = el.getBoundingClientRect();
    const host = (
      selector ? el.closest(selector) : el.parentElement
    ).getBoundingClientRect();
    const style = getComputedStyle(el);
    const px = (name) => parseFloat(style.getPropertyValue(name));
    return {
      width: box.width,
      height: box.height,
      slot: px("--m-icon-size"),
      icon: px("--m-icon"),
      stroke: style.stroke,
      color: style.color,
      dx: box.left + box.width / 2 - (host.left + host.width / 2),
      dy: box.top + box.height / 2 - (host.top + host.height / 2),
    };
  }, against);

for (const theme of ["light", "dark"]) {
  test(`every icon slot sizes a Lucide icon in ${theme}`, async ({ page }) => {
    const errors = await open(page, theme);
    const icons = page.locator("svg.lucide");
    // Every slot in the fixture: a missing icon would make this vacuous.
    expect(await icons.count()).toBeGreaterThanOrEqual(29);
    for (const svg of await icons.all()) {
      const m = await measure(svg);
      const name = await svg.getAttribute("class");
      expect(m.slot, name).toBeGreaterThan(0);
      expect(m.width, name).toBe(m.slot);
      expect(m.height, name).toBe(m.slot);
      // Lucide strokes with currentColor, so it takes the slot's colour.
      expect(m.stroke, name).toBe(m.color);
      expect(Math.abs(m.dy), name).toBeLessThanOrEqual(1);
    }
    await accessibility(page);
    expect(errors).toEqual([]);
  });
}

test("Button icons are --m-icon square and centred on the label", async ({
  page,
}) => {
  await open(page, "light");
  const buttons = page.locator('[data-slot="button"] .m-button');
  expect(await buttons.count()).toBeGreaterThanOrEqual(5);
  for (const button of await buttons.all()) {
    const svg = button.locator("svg.lucide");
    const m = await measure(svg, ".m-button");
    expect(m.width).toBe(m.icon);
    expect(m.height).toBe(m.icon);
    expect(Math.abs(m.dy)).toBeLessThanOrEqual(1);
  }
  // The icon-only button centres its icon both ways.
  const only = await measure(
    page.getByRole("button", { name: "Settings", exact: true }).locator("svg"),
    ".m-button",
  );
  expect(Math.abs(only.dx)).toBeLessThanOrEqual(0.5);
  expect(Math.abs(only.dy)).toBeLessThanOrEqual(0.5);
});

test("Input leading and trailing icons are --m-icon square and centred on the text box", async ({
  page,
}) => {
  await open(page, "light");
  for (const name of ["Search", "Email"]) {
    const input = page.getByRole("textbox", { name, exact: true });
    const group = page.locator(".m-input-group", { has: input });
    const svg = group.locator("svg.lucide");
    const m = await measure(svg, ".m-input-group");
    const box = await group.boundingBox();
    const icon = await svg.boundingBox();
    expect(m.width).toBe(m.icon);
    expect(m.height).toBe(m.icon);
    // Centred on the text box, inside it.
    expect(Math.abs(m.dy)).toBeLessThanOrEqual(1);
    expect(icon.x).toBeGreaterThan(box.x);
    expect(icon.x + icon.width).toBeLessThan(box.x + box.width);
  }
});

test("FeatureGrid and MetricGroup centre an icon in its tile", async ({
  page,
}) => {
  await open(page, "light");
  const tiles = [
    ...(await page.locator(".m-feature-icon svg.lucide").all()),
    ...(await page.locator(".m-metric-icon svg.lucide").all()),
  ];
  expect(tiles.length).toBe(6);
  for (const svg of tiles) {
    const m = await measure(svg, ".m-feature-icon, .m-metric-icon");
    expect(m.width).toBe(m.slot);
    expect(Math.abs(m.dx)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(m.dy)).toBeLessThanOrEqual(0.5);
  }
});

test("Dropdown menu items size a Lucide icon", async ({ page }) => {
  await open(page, "light");
  await page.getByRole("button", { name: "More actions" }).click();
  const items = page.getByRole("menuitem");
  await expect(items.first()).toBeVisible();
  for (const svg of await page.locator(".m-menu-icon svg.lucide").all()) {
    const m = await measure(svg, '[role="menuitem"]');
    expect(m.width).toBe(m.icon);
    expect(Math.abs(m.dy)).toBeLessThanOrEqual(1);
  }
  expect(await page.locator(".m-menu-icon svg.lucide").count()).toBe(2);
});
