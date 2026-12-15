// Workbench in the built playground: picking, focus, the sticky list, the
// narrow layout, long text, surfaces and the inverse band. The fixture is
// previews/WorkbenchPreview.tsx.
import { test, expect } from "@playwright/test";
import { accessibility, contrast, overflow } from "../support/preview.mjs";

async function open(
  page,
  { theme = "light", width = 1280, height = 900 } = {},
) {
  await page.setViewportSize({ width, height });
  await page.goto(
    "/?" + new URLSearchParams({ component: "Workbench", theme }),
  );
  const root = page.locator('[data-mortar-preview="Workbench"]');
  const list = root.getByRole("navigation", { name: "Requests", exact: true });
  await expect(list).toBeVisible();
  const bench = root.locator(".m-workbench").first();
  return {
    root,
    list,
    bench,
    row: (name) => list.getByRole("button", { name }),
    detail: (name) => root.getByRole("region", { name, exact: true }),
    back: bench.getByRole("button", { name: "Back to list" }),
  };
}
const DESK = "Walnut desk, scratched top";
const SOFA = "Evening slot for the sofa";

test("wide: the detail sits beside the list and a pick leaves focus on the row", async ({
  page,
}) => {
  const { list, row, detail, back } = await open(page);
  const left = await list.boundingBox();
  const right = await detail(DESK).boundingBox();
  expect(right.x).toBeGreaterThanOrEqual(left.x + left.width - 1);
  expect(Math.abs(right.y - left.y)).toBeLessThanOrEqual(1);
  await expect(back).toBeHidden();

  await row(/^Evening slot/).click();
  await expect(detail(SOFA)).toContainText("Jon is home after six");
  await expect(row(/^Evening slot/)).toBeFocused();
  await expect(row(/^Evening slot/)).toHaveAttribute("aria-current", "true");
  await expect(list.locator("[aria-current]")).toHaveCount(1);
  await overflow(page);
});

test("wide: the list stays in view with its own scroll", async ({ page }) => {
  const { list, bench, row } = await open(page, { height: 320 });
  // A long detail, so the page scrolls past the list's own height.
  await bench.locator(".m-workbench-detail").evaluate((el) => {
    el.style.minHeight = "1500px";
  });
  const scroller = list.locator(".m-workbench-scroll");
  expect(
    await scroller.evaluate((el) => el.scrollHeight > el.clientHeight),
  ).toBe(true);
  await bench.evaluate((el) => {
    window.scrollBy(0, el.getBoundingClientRect().top + 400);
  });
  const top = () =>
    scroller.evaluate((el) => Math.round(el.getBoundingClientRect().top));
  await expect.poll(top).toBe(0);
  // The list scrolls without moving the page.
  const before = await page.evaluate(() => window.scrollY);
  await scroller.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await expect(row(/^Evening slot/)).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => window.scrollY)).toBe(before);

  // A pick brings the start of the new detail back into view.
  await row(/^Evening slot/).click();
  const detail = bench.locator(".m-workbench-detail");
  await expect
    .poll(() => detail.evaluate((el) => el.getBoundingClientRect().top))
    .toBeGreaterThanOrEqual(0);
  await expect(row(/^Evening slot/)).toBeFocused();
});

test("the list and the moves stop below a fixed header (--m-sticky-top)", async ({
  page,
}) => {
  const { list, bench } = await open(page, { height: 400 });
  await bench.evaluate((el) => {
    el.style.setProperty("--m-sticky-top", "64px");
    el.querySelector(".m-workbench-detail").style.minHeight = "1500px";
    window.scrollBy(0, el.getBoundingClientRect().top + 400);
  });
  const box = () =>
    list.locator(".m-workbench-scroll").evaluate((el) => {
      const { top, bottom } = el.getBoundingClientRect();
      return [Math.round(top), bottom <= window.innerHeight + 1];
    });
  await expect.poll(box).toEqual([64, true]);
});

for (const width of [390, 1023])
  test(`narrow (${width}px): a pick moves to the detail and Back returns to the row`, async ({
    page,
  }) => {
    const { list, row, detail, back } = await open(page, {
      width,
      height: 700,
    });
    const above = await list.boundingBox();
    const below = await detail(DESK).boundingBox();
    expect(below.y).toBeGreaterThanOrEqual(above.y + above.height - 1);
    // Showing the first item on load moves nothing.
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expect(page.locator("body")).toBeFocused();

    await row(/^Evening slot/).click();
    await expect(detail(SOFA)).toBeFocused();
    await expect(detail(SOFA)).toBeInViewport();
    const top = await detail(SOFA).evaluate(
      (el) => el.getBoundingClientRect().top,
    );
    expect(top).toBeGreaterThanOrEqual(0);
    expect(top).toBeLessThan(350);

    await back.click();
    await expect(row(/^Evening slot/)).toBeFocused();
    await expect(row(/^Evening slot/)).toBeInViewport({ ratio: 1 });

    // Picking the row that is already current moves to its detail again.
    await page.keyboard.press("Enter");
    await expect(detail(SOFA)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(back).toBeFocused();
    await overflow(page);
  });

test("from 1024px the detail is beside the list", async ({ page }) => {
  const { list, detail, back } = await open(page, { width: 1024 });
  const left = await list.boundingBox();
  expect((await detail(DESK).boundingBox()).x).toBeGreaterThan(left.x + 300);
  await expect(back).toBeHidden();
  await overflow(page);
});

test("a list with no detail fills the width and its rows are links", async ({
  page,
}) => {
  const { root } = await open(page);
  const reports = root.getByRole("navigation", { name: "Reports" });
  const bench = root.locator(".m-workbench").nth(1);
  const outer = await bench.boundingBox();
  expect((await reports.boundingBox()).width).toBeGreaterThan(outer.width - 4);
  await reports.getByRole("link", { name: /^Stock on hand/ }).click();
  await expect(page).toHaveURL(/#stock$/);
});

test("narrow: a picked link moves to its detail, but not when it opens a new tab", async ({
  page,
}) => {
  const { root } = await open(page, { width: 390 });
  const link = root
    .getByRole("navigation", { name: "Archived requests" })
    .getByRole("link", { name: "Chair leg" });
  const detail = root.getByRole("region", { name: "Chair leg" });
  const opened = page.context().waitForEvent("page");
  await link.click({ modifiers: ["ControlOrMeta"] });
  await (await opened).close();
  await expect(detail).not.toBeFocused();
  await link.click();
  await expect(detail).toBeFocused();
});

test("long text stays inside its row", async ({ page }) => {
  for (const width of [390, 1280]) {
    const { row } = await open(page, { width });
    const long = row(/^Replacement shelf brackets/);
    const parts = await long.evaluate((el) => {
      const outer = el.getBoundingClientRect();
      return [...el.children].every((child) => {
        const inner = child.getBoundingClientRect();
        return (
          inner.left >= outer.left - 0.5 && inner.right <= outer.right + 0.5
        );
      });
    });
    expect(parts).toBe(true);
    await overflow(page);
  }
});

for (const surface of ["bordered", "raised", "flat"])
  test(`follows the brand's ${surface} surface like Card`, async ({ page }) => {
    const { root } = await open(page);
    const look = await root.evaluate((el, surface) => {
      el.setAttribute("data-mortar-surface", surface);
      const card = document.createElement("div");
      card.className = "m-card";
      el.append(card);
      const pick = (node) => {
        const s = getComputedStyle(node);
        return [
          s.borderTopWidth,
          s.borderTopColor,
          s.backgroundColor,
          s.boxShadow,
        ];
      };
      return [pick(el.querySelector(".m-workbench")), pick(card)];
    }, surface);
    expect(look[0]).toEqual(look[1]);
  });

for (const theme of ["light", "dark"])
  for (const width of [390, 1280])
    test(`passes axe and stays legible on inverse (${theme}, ${width}px)`, async ({
      page,
    }) => {
      const { root } = await open(page, { theme, width });
      await accessibility(page, '[data-mortar-preview="Workbench"]');
      const current = root
        .getByRole("navigation", { name: "Archived requests" })
        .getByRole("link", { name: "Chair leg" });
      await expect(current).toHaveAttribute("aria-current", "page");
      const [ink, paper] = await current.evaluate((el) => {
        const s = getComputedStyle(el);
        return [s.color, s.backgroundColor];
      });
      expect(contrast(ink, paper)).toBeGreaterThanOrEqual(4.5);
    });

test("forced colours outline the current row", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  const { list } = await open(page);
  expect(
    await list
      .locator("[aria-current]")
      .evaluate((el) => getComputedStyle(el).outlineStyle),
  ).toBe("solid");
});
