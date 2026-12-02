// An embedded widget inside an open shadow root on a third-party page
// (tests/browser/fixtures/shadow): Mortar's stylesheet and a container-scoped
// ThemeProvider live in the shadow root, and the page has its own hostile
// styles and none of Mortar's. "Embedding in a shadow root" in docs/theming.md
// records what this proves.
import { test, expect } from "@playwright/test";
import { useFixtureServer } from "../support/fixture-server.mjs";

const base = useFixtureServer(test, "shadow");

/** Runs `fn(shadowRoot, arg)` in the page. */
const inShadow = (page, fn, arg) =>
  page.evaluate(
    ([source, arg]) =>
      new Function(`return (${source})`)()(
        document.getElementById("widget-host").shadowRoot,
        arg,
      ),
    [fn.toString(), arg],
  );
const activeLabel = (page) =>
  inShadow(page, (shadow) => {
    const el = shadow.activeElement;
    return el?.getAttribute("aria-label") || el?.textContent?.trim() || null;
  });

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 420, height: 800 });
  await page.goto(base());
  await expect(page.getByRole("button", { name: "Order now" })).toBeVisible();
});

test("tokens, theme and component styles resolve inside the shadow root", async ({
  page,
}) => {
  const tokens = await inShadow(page, (shadow) => {
    const wrapper = shadow.querySelector('[data-m-component="ThemeProvider"]');
    const style = getComputedStyle(wrapper);
    const read = (name) => style.getPropertyValue(name).trim();
    return {
      appearance: wrapper.getAttribute("data-mortar-appearance"),
      space: read("--m-space-4"),
      radius: read("--m-radius"),
      control: read("--m-control"),
      overlay: read("--m-z-overlay"),
      duration: read("--m-duration"),
      surface: read("--m-surface"),
      hostSurface: getComputedStyle(document.documentElement)
        .getPropertyValue("--m-surface")
        .trim(),
    };
  });
  expect(tokens.appearance).toBe("dark");
  // The scales are declared on :root, which a shadow tree does not have.
  expect(tokens.space).toBe("16px");
  expect(tokens.radius).not.toBe("");
  expect(tokens.control).not.toBe("");
  expect(tokens.overlay).toBe("100");
  expect(tokens.duration).not.toBe("");
  expect(tokens.surface).not.toBe("");
  // Nothing leaks out: the page has no Mortar tokens.
  expect(tokens.hostSurface).toBe("");

  const bar = page.locator(".m-launcher-bar");
  const button = page.getByRole("button", { name: "Order now" });
  const painted = await button.evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      background: s.backgroundColor,
      radius: s.borderTopLeftRadius,
      transform: s.textTransform,
      font: s.fontFamily,
    };
  });
  // The page's `button { … !important }` and its font do not reach in.
  expect(painted.background).not.toBe("rgb(255, 0, 0)");
  expect(painted.radius).not.toBe("0px");
  expect(painted.transform).toBe("none");
  expect(painted.font).not.toContain("Courier");
  // The dark container surface is painted, not the page's white.
  expect(
    await bar.evaluate((el) => getComputedStyle(el).backgroundColor),
  ).not.toMatch(/^rgba?\(255, 255, 255|^rgba\(0, 0, 0, 0\)/);

  // And nothing leaks out: the page's own button keeps the page's styles.
  expect(
    await page
      .locator("#host-action")
      .evaluate((el) => getComputedStyle(el).backgroundColor),
  ).toBe("rgb(255, 0, 0)");
});

test("a contained full-height sheet opens inside the shadow root and traps focus", async ({
  page,
}) => {
  const opener = page.getByRole("button", { name: "Order now" });
  await opener.focus();
  await page.keyboard.press("Enter");
  const sheet = page.getByRole("dialog", { name: "Northwind Kitchen" });
  await expect(sheet).toBeVisible();
  expect(
    await sheet.evaluate(
      (el) =>
        el.getRootNode() === document.getElementById("widget-host").shadowRoot,
    ),
  ).toBe(true);
  // Full height: the panel covers the viewport, and the page's h2 rule
  // does not restyle its title.
  const box = await sheet.locator(".m-slide-over").boundingBox();
  expect(Math.round(box.width)).toBe(420);
  expect(Math.round(box.height)).toBe(800);
  expect(
    await sheet
      .getByRole("heading", { name: "Northwind Kitchen" })
      .evaluate((el) => getComputedStyle(el).fontSize),
  ).toBe("17px");

  // Focus moved into the sheet and Tab never leaves it.
  const inside = () =>
    inShadow(page, (shadow) =>
      shadow.querySelector('[role="dialog"]').contains(shadow.activeElement),
    );
  expect(await inside()).toBe(true);
  const seen = new Set();
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press("Tab");
    expect(await inside()).toBe(true);
    seen.add(await activeLabel(page));
  }
  // It wrapped: fewer distinct stops than presses, and the first came round.
  expect(seen.size).toBeLessThan(14);
  expect(seen.has("Close panel")).toBe(true);
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press("Shift+Tab");
    expect(await inside()).toBe(true);
  }

  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  expect(await activeLabel(page)).toBe("Order now");
});

test("tabs, the menu, the stepper and a confirmation work inside the sheet", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Order now" }).click();
  const sheet = page.getByRole("dialog", { name: "Northwind Kitchen" });

  // Arrow keys move between tabs (the lookup uses the tablist's own root).
  await sheet.getByRole("tab", { name: "All" }).focus();
  await page.keyboard.press("ArrowRight");
  expect(await activeLabel(page)).toBe("Mains");
  await expect(sheet.getByRole("tab", { name: "Mains" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(
    sheet.getByRole("button", { name: /Blood orange soda/ }),
  ).toHaveCount(0);

  // Tap to add, then remove one: focus returns to the row.
  const add = sheet.getByRole("button", { name: /^Add Margherita/ });
  await add.click();
  await add.click();
  const stepper = sheet.getByRole("group", { name: "Margherita quantity" });
  await expect(stepper.getByRole("status")).toHaveText("2");
  await stepper
    .getByRole("button", { name: "Decrease Margherita quantity" })
    .click();
  await sheet.getByRole("button", { name: "Remove one Margherita" }).click();
  await expect(stepper.getByRole("status")).toHaveText("0");
  expect(await activeLabel(page)).toMatch(/^Add Margherita/);

  // A contained confirmation opens over the sheet, in the shadow root.
  await add.click();
  const clear = sheet.getByRole("button", { name: "Clear basket" });
  await clear.click();
  const confirm = page.getByRole("dialog", { name: "Clear your basket?" });
  await expect(confirm).toBeVisible();
  expect(
    await confirm.evaluate(
      (el) =>
        el.getRootNode() === document.getElementById("widget-host").shadowRoot,
    ),
  ).toBe(true);
  expect(await activeLabel(page)).toBe("Cancel");
  await page.keyboard.press("Escape");
  await expect(confirm).toHaveCount(0);
  await expect(sheet).toBeVisible();
  expect(await activeLabel(page)).toBe("Clear basket");
  await clear.click();
  await confirm.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(stepper.getByRole("status")).toHaveText("0");
});

test("the closed launcher leaves the page usable", async ({ page }) => {
  const host = page.locator("#host-action");
  await host.click();
  await expect(host).toBeFocused();
  const bar = await page.locator(".m-launcher-bar").boundingBox();
  // Pinned to the bottom edge across the viewport.
  expect(Math.round(bar.y + bar.height)).toBe(800);
  expect(Math.round(bar.width)).toBe(420);
});

test("on a phone the menu drops its images and the bar its second line", async ({
  page,
}) => {
  const second = page.locator(".m-launcher-bar-text > span");
  await expect(second).toBeHidden();
  await expect(page.locator(".m-launcher-bar-text > strong")).toBeVisible();
  await page.getByRole("button", { name: "Order now" }).click();
  const image = page.locator(".m-menu-list-image").first();
  await expect(image).toBeHidden();
  await page.keyboard.press("Escape");

  // Wide enough, both come back.
  await page.setViewportSize({ width: 900, height: 800 });
  await expect(second).toBeVisible();
  await page.getByRole("button", { name: "Order now" }).click();
  await expect(image).toBeVisible();
});

test("known limit: a Headless UI menu portals to the page, outside the shadow root", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Order now" }).click();
  await page.getByRole("button", { name: "More" }).click();
  const menu = page.getByRole("menu");
  await expect(menu).toBeAttached();
  const where = await menu.evaluate((el) => ({
    inDocument: el.getRootNode() === document,
    themed: !!el.closest("[data-mortar]"),
    background: getComputedStyle(el).backgroundColor,
  }));
  // It carries the container's theme attributes but sits where the widget's
  // stylesheet does not apply, so it is unstyled. When menus learn to portal
  // into the shadow root, update this test and docs/theming.md.
  expect(where).toEqual({
    inDocument: true,
    themed: true,
    background: "rgba(0, 0, 0, 0)",
  });
});
