// #201: the open state of nested navigation in Sidebar, AppShell and
// DocsShell: toggling, the current page moving, controlled and remembered.
import { test, expect } from "@playwright/test";
import { useFixtureServer } from "../support/fixture-server.mjs";
import { accessibility } from "../support/preview.mjs";

const base = useFixtureServer(test, "nav-tree");

async function open(page, name = "", hash = "") {
  await page.goto(`${base()}/?case=${name}${hash}`);
  const nav = page.getByRole("navigation").first();
  await expect(nav).toBeVisible();
  return {
    nav,
    link: (label) => nav.getByRole("link", { name: label, exact: true }),
    toggle: (label) =>
      nav.getByRole("button", { name: `${label} pages`, exact: true }),
  };
}
const expanded = (locator, value) =>
  expect(locator).toHaveAttribute("aria-expanded", String(value));

test("a parent's title goes to its page, and its button shows its pages", async ({
  page,
}) => {
  const { link, toggle, nav } = await open(page);
  await expanded(toggle("Guides"), true);
  await expect(link("Regions")).toBeHidden();
  // The title navigates, and the pages under the page it opens show.
  await link("Deploy").click();
  await expect(page).toHaveURL(/#deploy$/);
  await expect(link("Deploy")).toHaveAttribute("aria-current", "page");
  await expect(link("Regions")).toBeVisible();
  // The button only shows and hides, by keyboard too.
  await toggle("Deploy").focus();
  await page.keyboard.press("Enter");
  await expect(link("Regions")).toBeHidden();
  await page.keyboard.press("Space");
  await expect(link("Regions")).toBeVisible();
  await expect(page).toHaveURL(/#deploy$/);
  await expect(toggle("Deploy")).toBeFocused();
  // A parent without a page is one button.
  const team = nav.getByRole("button", { name: "Team", exact: true });
  await expanded(team, true);
  await team.click();
  await expect(link("People")).toBeHidden();
  await accessibility(page, "nav");
});

test("the current page's parents open when it moves, and can still be closed", async ({
  page,
}) => {
  const { link, toggle } = await open(page, "", "#rollbacks");
  await expect(link("Rollbacks")).toBeVisible();
  await toggle("Guides").click();
  await expect(link("Rollbacks")).toBeHidden();
  await expanded(toggle("Guides"), false);
  // Moving to another page inside it opens it again.
  await page.evaluate(() => (location.hash = "#regions"));
  await expect(link("Regions")).toBeVisible();
  await expect(link("Regions")).toHaveAttribute("aria-current", "page");
  // What was open stays open when the page moves away.
  await page.evaluate(() => (location.hash = "#home"));
  await expect(link("Home")).toHaveAttribute("aria-current", "page");
  await expect(link("Rollbacks")).toBeVisible();
});

test("controlled: the app holds the open items", async ({ page }) => {
  const { link, toggle } = await open(page, "controlled");
  const items = page.getByLabel("Open items");
  await expect(items).toHaveText("");
  await expanded(toggle("Guides"), false);
  await toggle("Guides").click();
  await expect(items).toHaveText("#guides");
  await toggle("Deploy").click();
  await expect(items).toHaveText("#guides #deploy");
  await page.getByRole("button", { name: "Close all" }).click();
  await expect(link("Domains")).toBeHidden();
  // The app is asked to open the parents of a page it moves to.
  await page.evaluate(() => (location.hash = "#rollbacks"));
  await expect(items).toHaveText("#guides #deploy #advanced");
  await expect(link("Rollbacks")).toBeVisible();
});

test("remembered: the open items survive a reload", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const { link, toggle } = await open(page, "remember");
  await toggle("Deploy").click();
  await toggle("Guides").click();
  await expect(link("Deploy")).toBeHidden();
  await page.reload();
  await expanded(toggle("Guides"), false);
  await toggle("Guides").click();
  await expect(link("Regions")).toBeVisible();
  // A remembered closed parent still opens for the current page.
  await toggle("Guides").click();
  await page.goto(`${base()}/?case=remember#domains`);
  await page.reload();
  await expect(link("Domains")).toBeVisible();
  // That was not the person's choice: elsewhere, what they closed is closed.
  await page.goto(`${base()}/?case=remember#home`);
  await page.reload();
  await expanded(toggle("Guides"), false);
  // Something else under the key is ignored.
  for (const value of ["not json", "[1]", "null", '{"#guides":"no"}']) {
    await page.evaluate((v) => localStorage.setItem("docs-nav", v), value);
    await page.goto(`${base()}/?case=remember&v=${value.length}`);
    await expanded(toggle("Guides"), true);
  }
  expect(errors).toEqual([]);
});

test("remembering does nothing when storage is blocked", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("blocked", "SecurityError");
      },
    });
  });
  const { link, toggle } = await open(page, "remember");
  await toggle("Guides").click();
  await expect(link("Domains")).toBeHidden();
  expect(errors).toEqual([]);
});

for (const [name, menu] of [
  ["app", "Menu"],
  ["docs", "Menu"],
])
  test(`${name}: the drawer and the sidebar share the open items`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const { toggle } = await open(page, name);
    await toggle("Deploy").click();
    await page.setViewportSize({ width: 390, height: 800 });
    await page.getByRole("button", { name: menu, exact: true }).click();
    const drawer = page.getByRole("dialog");
    await expect(drawer.getByRole("link", { name: "Regions" })).toBeVisible();
    // Showing pages leaves the drawer open; going to a page closes it.
    await drawer.getByRole("button", { name: "Advanced pages" }).click();
    await drawer.getByRole("link", { name: "Rollbacks" }).click();
    await expect(drawer).toHaveCount(0);
    await expect(page).toHaveURL(/#rollbacks$/);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.reload();
    await expanded(toggle("Advanced"), true);
  });
