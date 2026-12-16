// #347: OnThisPage beside the page in StackedShell and DocsShell: it marks
// the heading in view as the page scrolls, and its links go to headings.
import { test, expect } from "@playwright/test";
import { useFixtureServer } from "../support/fixture-server.mjs";
import { accessibility, overflow } from "../support/preview.mjs";

const base = useFixtureServer(test, "on-this-page");
const list = (page) =>
  page.getByRole("navigation", { name: "On this page", exact: true });
const current = (page) => list(page).locator('[aria-current="location"]');
/** Puts a heading `offset` pixels under the top of the window. */
const scrollTo = (page, id, offset = 0) =>
  page.evaluate(
    ([id, offset]) =>
      window.scrollTo(
        0,
        document.getElementById(id).getBoundingClientRect().top +
          window.scrollY -
          offset,
      ),
    [id, offset],
  );

for (const name of ["stacked", "docs"])
  test(`${name}: the heading in view is marked as the page scrolls`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 700 });
    await page.goto(`${base()}/?case=${name}`);
    await expect(current(page)).toHaveText("Install");
    await scrollTo(page, "configure", 300);
    // Configure is on screen, but Install's section is still being read.
    await expect(current(page)).toHaveText("Install");
    await scrollTo(page, "configure");
    await expect(current(page)).toHaveText("Configure");
    await scrollTo(page, "tokens", -400);
    await expect(current(page)).toHaveText("Tokens");
    // The list stays on screen beside the page.
    await expect(list(page)).toBeInViewport();
    const [rail, heading] = await Promise.all([
      list(page).boundingBox(),
      page.locator("#tokens").boundingBox(),
    ]);
    expect(rail.x).toBeGreaterThan(heading.x + 300);
    // The end of the page is the last heading, though it never reaches the top.
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    await expect(current(page)).toHaveText("Help");
    await accessibility(page, "nav");
  });

for (const name of ["stacked", "docs"])
  test(`${name}: a link goes to its heading and is marked, by keyboard too`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 700 });
    await page.goto(`${base()}/?case=${name}`);
    await list(page).getByRole("link", { name: "Tokens" }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#tokens$/);
    await expect(page.locator("#tokens")).toBeInViewport();
    await expect(current(page)).toHaveText("Tokens");
    // Deploy cannot scroll to the top, and is still the one that was picked.
    await list(page).getByRole("link", { name: "Deploy" }).click();
    await expect(page).toHaveURL(/#deploy$/);
    await expect(current(page)).toHaveText("Deploy");
  });

test("docs: a heading it goes to is not under the fixed header", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await page.goto(`${base()}/?case=docs`);
  await list(page).getByRole("link", { name: "Configure" }).click();
  await expect(current(page)).toHaveText("Configure");
  const [header, heading] = await Promise.all([
    page.locator(".m-docs-header").boundingBox(),
    page.locator("#configure").boundingBox(),
  ]);
  expect(heading.y).toBeGreaterThanOrEqual(header.y + header.height);
});

test("a page that scrolls inside a pane is followed too", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await page.goto(`${base()}/?case=pane`);
  await expect(current(page)).toHaveText("Install");
  await page.getByTestId("pane").evaluate((el) => el.scrollTo(0, 1100));
  await expect(current(page)).toHaveText("Configure");
});

test("a page that fits the screen marks the heading that was picked", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${base()}/?case=short`);
  await expect(current(page)).toHaveText("Install");
  await list(page).getByRole("link", { name: "Tokens" }).click();
  await expect(current(page)).toHaveText("Tokens");
});

test("narrow screens give the page the full width, without the list", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  for (const name of ["stacked", "docs"]) {
    await page.goto(`${base()}/?case=${name}`);
    await expect(page.locator("#install")).toBeVisible();
    await expect(list(page)).toHaveCount(0);
    await overflow(page);
  }
});
