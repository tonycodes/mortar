// #349: StackedShell keeps every section on screen on a desktop, however
// many there are, instead of cutting the row off.
import { test, expect } from "@playwright/test";
import { useFixtureServer } from "../support/fixture-server.mjs";
import { accessibility, overflow } from "../support/preview.mjs";

const base = useFixtureServer(test, "stacked-sections");
const open = async (page, query, width = 1280) => {
  await page.setViewportSize({ width, height: 800 });
  await page.goto(`${base()}/?${query}`);
};
const nav = (page, name) => page.getByRole("navigation", { name, exact: true });
/** Links with any part outside the window or cut off by a box around them. */
const cutOff = (list) =>
  list.getByRole("link").evaluateAll((links) =>
    links
      .filter((link) => {
        const box = link.getBoundingClientRect();
        for (let el = link.parentElement; el; el = el.parentElement) {
          const clip = el.getBoundingClientRect();
          if (
            getComputedStyle(el).overflowX !== "visible" &&
            (box.right > clip.right + 1 || box.left < clip.left - 1)
          )
            return true;
        }
        return box.right > innerWidth || box.left < 0;
      })
      .map((link) => link.textContent),
  );
const boxes = (page, ...names) =>
  Promise.all(names.map((name) => nav(page, name).boundingBox()));

for (const variant of ["pills", "segmented"])
  for (const width of [1024, 1440])
    test(`${variant}: every one of many sections shows at ${width}px`, async ({
      page,
    }) => {
      await open(page, `sections=24&tabs=4&variant=${variant}`, width);
      await expect(nav(page, "Sections").getByRole("link")).toHaveCount(24);
      expect(await cutOff(nav(page, "Sections"))).toEqual([]);
      expect(await cutOff(nav(page, "Pages"))).toEqual([]);
      await overflow(page);
      // The tabs start a line of their own, level with the sections, and the
      // row grows to hold both.
      const [sections, tabs] = await boxes(page, "Sections", "Pages");
      expect(tabs.y).toBeGreaterThanOrEqual(sections.y + sections.height);
      expect(Math.abs(tabs.x - sections.x)).toBeLessThan(1);
      const row = await page.locator(".m-stacked-tabs").boundingBox();
      expect(row.y + row.height).toBeGreaterThanOrEqual(tabs.y + tabs.height);
      await accessibility(page, ".m-stacked-tabs");
    });

test("many tabs, with or without sections, all show", async ({ page }) => {
  for (const query of ["tabs=24", "sections=3&tabs=24"]) {
    await open(page, query);
    await expect(nav(page, "Pages").getByRole("link")).toHaveCount(24);
    expect(await cutOff(nav(page, "Pages"))).toEqual([]);
    await overflow(page);
  }
});

test("the last section is reached and opened by keyboard", async ({ page }) => {
  await open(page, "sections=24&tabs=4");
  const last = nav(page, "Sections").getByRole("link").last();
  await last.focus();
  await expect(last).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#section-24$/);
});

test("a few sections stay on one line with the tabs, a rule between them", async ({
  page,
}) => {
  await open(page, "sections=3&tabs=3");
  const [sections, tabs] = await boxes(page, "Sections", "Pages");
  const middle = (box) => box.y + box.height / 2;
  expect(Math.abs(middle(sections) - middle(tabs))).toBeLessThan(1);
  expect(tabs.x).toBeGreaterThanOrEqual(sections.x + sections.width + 16);
  const row = await page.locator(".m-stacked-tabs").boundingBox();
  expect(Math.round(row.height)).toBe(52);
  // 16px either side of the 1px rule.
  const [end, start] = await Promise.all([
    nav(page, "Sections").getByRole("link").last().boundingBox(),
    nav(page, "Pages").getByRole("link").first().boundingBox(),
  ]);
  expect(Math.round(start.x - (end.x + end.width))).toBe(33);
});

test("narrow screens keep one line each, which scrolls", async ({ page }) => {
  await open(page, "sections=24&tabs=4", 390);
  const [sections] = await boxes(page, "Sections");
  expect(sections.height).toBeLessThan(60);
  const last = nav(page, "Sections").getByRole("link").last();
  await last.focus();
  await expect(last).toBeInViewport();
  await overflow(page);
});
