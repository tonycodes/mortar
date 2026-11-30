import { test, expect } from "@playwright/test";
// Rendering and axe coverage for every export lives in mortar-fixtures.spec.mjs.
for (const theme of ["light", "dark"]) {
  test(`Mortar menu keyboard and escape: ${theme}`, async ({ page }) => {
    await page.goto(`/?component=Dropdown&theme=${theme}`);
    const button = page.getByRole("button", { name: "Actions", exact: true });
    await button.focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("menu")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(button).toBeFocused();
  });
  test(`Mortar modal traps focus and restores it: ${theme}`, async ({
    page,
  }) => {
    await page.goto(`/?component=Modal&theme=${theme}`);
    const button = page.getByRole("button", { name: "Open dialog" });
    await button.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press("Tab");
      expect(
        await dialog.evaluate((e) => e.contains(document.activeElement)),
      ).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(button).toBeFocused();
  });
  test(`Mortar controlled choice fields: ${theme}`, async ({ page }) => {
    await page.goto(`/?component=Checkbox&theme=${theme}`);
    const checkbox = page.getByRole("checkbox", {
      name: "Email notifications",
    });
    await expect(checkbox).not.toBeChecked();
    await checkbox.click();
    await expect(checkbox).toBeChecked();
    await page.goto(`/?component=Switch&theme=${theme}`);
    const toggle = page.getByRole("switch", { name: "Automatic updates" });
    await expect(toggle).not.toBeChecked();
    await toggle.click();
    await expect(toggle).toBeChecked();
    await page.goto(`/?component=RadioGroup&theme=${theme}`);
    const radio = page.getByRole("radio", { name: /Advanced/ });
    await radio.click();
    await expect(radio).toBeChecked();
    await page.goto(`/?component=Select&theme=${theme}`);
    const select = page.getByLabel("Environment", { exact: true });
    await select.selectOption("second");
    await expect(select).toHaveValue("second");
  });
}
test("Skeleton reads one label per group and stops shimmering under reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/?component=Skeleton&theme=light");
  const root = page.locator('[data-mortar-preview="Skeleton"]');
  const skeletons = root.locator('[data-m-component="Skeleton"]');
  await expect(skeletons).toHaveCount(8);
  // Shapes are hidden; only the labels given are read, once per group.
  await expect(
    root.locator(".m-skeleton-shape:not([aria-hidden])"),
  ).toHaveCount(0);
  await expect(root.locator(".m-sr-only")).toHaveText([
    "Loading revenue",
    "Loading members",
  ]);
  // Two text lines: the last is shorter than the first.
  const [first, last] = await root
    .locator(".m-skeleton:not([data-variant]) >> nth=1")
    .locator(".m-skeleton-shape")
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width));
  expect(last).toBeLessThan(first);
  // A circle stays round beside its lines.
  const circle = await root
    .locator('.m-skeleton[data-variant="circle"]')
    .first()
    .boundingBox();
  expect(circle.width).toBe(40);
  expect(circle.height).toBe(40);
  const animation = () =>
    root
      .locator(".m-skeleton-shape")
      .first()
      .evaluate((el) => getComputedStyle(el).animationName);
  expect(await animation()).toBe("m-skeleton");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await animation()).toBe("none");
});
