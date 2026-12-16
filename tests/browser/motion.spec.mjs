import { test, expect } from "@playwright/test";
// Overlay motion. The suite runs with reduced motion (playwright.config.mjs),
// where nothing transitions; these tests lift it to check that overlays ease
// in and out, are removed once they have left, and keep focus handling.

/** Records every CSS transition that starts, as "class-or-tag:property". */
async function recordTransitions(page) {
  await page.evaluate(() => {
    window.__transitions = [];
    document.addEventListener(
      "transitionrun",
      (event) => {
        const el = event.target;
        const name =
          [...el.classList].find((c) => c.startsWith("m-")) ??
          el.tagName.toLowerCase();
        window.__transitions.push(`${name}:${event.propertyName}`);
      },
      true,
    );
  });
  return {
    take: () => page.evaluate(() => window.__transitions.splice(0, Infinity)),
  };
}

test.describe("with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("Modal eases in, eases out, unmounts and returns focus", async ({
    page,
  }) => {
    await page.goto("/?component=Modal&theme=light");
    const opener = page.getByRole("button", { name: "Open dialog" });
    await expect(opener).toBeVisible();
    const transitions = await recordTransitions(page);

    await opener.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const panel = dialog.locator(".m-dialog-panel");
    // It settles open: no closed state, fully opaque and at full scale.
    await expect(panel).not.toHaveAttribute("data-closed");
    await expect(panel).toHaveCSS("opacity", "1");
    await expect(panel).toHaveCSS("scale", "none");
    const entered = await transitions.take();
    expect(entered).toEqual(
      expect.arrayContaining([
        "m-backdrop:opacity",
        "m-dialog-panel:opacity",
        "m-dialog-panel:scale",
      ]),
    );
    // Focus moved into the dialog while it was entering.
    expect(
      await dialog.evaluate((el) => el.contains(document.activeElement)),
    ).toBe(true);

    // Let the entrance finish (Headless UI drops data-enter once every
    // transition has ended), so the exit below is a full leave, not an
    // interrupted entrance, even on a loaded machine.
    for (const el of [panel, page.locator(".m-backdrop")])
      await expect(el).not.toHaveAttribute("data-enter");
    await page.keyboard.press("Escape");
    // It leaves through the closed state, then is removed.
    await expect(dialog).toHaveCount(0);
    expect(await transitions.take()).toEqual(
      expect.arrayContaining(["m-backdrop:opacity", "m-dialog-panel:opacity"]),
    );
    await expect(opener).toBeFocused();
    await expect(page.locator(".m-backdrop")).toHaveCount(0);
  });

  test("SlideOver slides in from its edge", async ({ page }) => {
    await page.goto("/?component=SlideOver&theme=light");
    const transitions = await recordTransitions(page);
    const opener = page.getByRole("button", { name: "Add variable" });
    await opener.click();
    const panel = page.locator(".m-slide-over");
    await expect(panel).toBeVisible();
    await expect(panel).toHaveCSS("translate", "none");
    expect(await transitions.take()).toContain("m-slide-over:translate");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(opener).toBeFocused();
  });

  test("Dropdown menu fades in and is removed after closing", async ({
    page,
  }) => {
    await page.goto("/?component=Dropdown&theme=light");
    const transitions = await recordTransitions(page);
    const button = page.getByRole("button", { name: "Actions", exact: true });
    await button.focus();
    await page.keyboard.press("ArrowDown");
    const menu = page.getByRole("menu");
    await expect(menu).toBeVisible();
    await expect(menu).toHaveCSS("opacity", "1");
    expect(await transitions.take()).toContain("m-menu:opacity");
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await expect(button).toBeFocused();
  });

  test("Popover fades in and is removed after closing", async ({ page }) => {
    await page.goto("/?component=Popover&theme=light");
    const transitions = await recordTransitions(page);
    const filters = page.getByRole("button", { name: "Filters" });
    await filters.focus();
    await page.keyboard.press("Enter");
    const panel = page.getByRole("group", { name: "Filter orders" });
    await expect(panel).toBeVisible();
    await expect(panel).toHaveCSS("opacity", "1");
    expect(await transitions.take()).toContain("m-popover:opacity");
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
    await expect(filters).toBeFocused();
  });

  test("DatePicker fades in, focuses the chosen day and returns focus", async ({
    page,
  }) => {
    await page.goto("/?component=DatePicker&theme=light");
    const transitions = await recordTransitions(page);
    const trigger = page.getByRole("button", { name: /^Check-in/ });
    await trigger.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Check-in" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveCSS("opacity", "1");
    expect(await transitions.take()).toContain("m-popover:opacity");
    await expect(
      dialog.getByRole("gridcell", { name: /^Saturday,? 12 December 2026$/ }),
    ).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test("a toast eases in, and a dismissed one eases out, then is removed", async ({
    page,
  }) => {
    await page.goto("/?component=Toaster&theme=light");
    const toasts = page.locator(".m-toaster li");
    await expect(toasts).toHaveCount(1);
    const transitions = await recordTransitions(page);
    await page.getByRole("button", { name: "Show toast" }).click();
    await expect(toasts).toHaveCount(2);
    await expect(toasts.last()).toHaveCSS("opacity", "1");
    expect(await transitions.take()).toContain("li:opacity");
    const dismiss = page.getByRole("button", { name: "Dismiss Copied URL" });
    await dismiss.click();
    // Focus leaves the toast before it goes, never to the page body.
    await expect(page.locator("body")).not.toBeFocused();
    await expect(toasts).toHaveCount(1);
    await expect(dismiss).toHaveCount(0);
    expect(await transitions.take()).toContain("li:opacity");
    await expect(toasts.first()).toContainText("Deployed to production");
  });

  test("a toast that times out eases out like a dismissed one", async ({
    page,
  }) => {
    await page.clock.install({ time: new Date("2026-12-16T10:00:00Z") });
    await page.goto("/?component=Toaster&theme=light");
    await page.clock.pauseAt(new Date("2026-12-16T11:00:00Z"));
    const copied = page
      .locator(".m-toaster li")
      .filter({ hasText: "Copied URL" });
    await page.getByRole("button", { name: "Show toast" }).click();
    await expect(copied).toHaveCSS("opacity", "1");
    const transitions = await recordTransitions(page);
    await page.clock.runFor(5100);
    await expect(copied).toHaveCount(0);
    expect(await transitions.take()).toContain("li:opacity");
  });
});

test("reduced motion: overlays open and close with no transition", async ({
  page,
}) => {
  await page.goto("/?component=Modal&theme=light");
  const opener = page.getByRole("button", { name: "Open dialog" });
  await expect(opener).toBeVisible();
  const transitions = await recordTransitions(page);
  await opener.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const panel = dialog.locator(".m-dialog-panel");
  await expect(panel).toHaveCSS("transition-duration", "0s");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
  expect(await transitions.take()).toEqual([]);
  // Controls do not ease either.
  await expect(opener).toHaveCSS("transition-duration", "0s");
});
