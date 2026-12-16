// #348: editing a PageTree: opening, dragging, the keyboard, rename and the
// row menu. The fixture keeps the tree, as an app would.
import { test, expect } from "@playwright/test";
import { useFixtureServer } from "../support/fixture-server.mjs";
import { accessibility, overflow } from "../support/preview.mjs";

const base = useFixtureServer(test, "page-tree");
const tree = (page) => page.getByRole("navigation", { name: "Pages" });
const row = (page, id) => tree(page).locator(`[data-page="${id}"]`);
const link = (page, name) =>
  tree(page).getByRole("link", { name, exact: true });
const outline = (page) => page.getByLabel("Outline");
const log = (page) => page.getByLabel("Log");
const status = (page) => tree(page).getByRole("status");
const START = "Home Guides(Install Deploy) API(Auth) FAQ";

const choose = async (page, label, action) => {
  await row(page, label.toLowerCase()).hover();
  await tree(page)
    .getByRole("button", { name: `Actions for ${label}`, exact: true })
    .click();
  await page.getByRole("menuitem", { name: action, exact: true }).click();
};
/** Drags one row to a height of another: 0 is its top edge, 1 its bottom. */
const drag = async (page, id, target, at) => {
  const box = await row(page, target).boundingBox();
  await row(page, id).dragTo(row(page, target), {
    sourcePosition: { x: 60, y: 8 },
    targetPosition: { x: 60, y: Math.min(box.height - 1, box.height * at) },
  });
};

test.beforeEach(async ({ page }) => {
  await page.goto(`${base()}/`);
  await expect(outline(page)).toHaveText(START);
});

test("groups open from their title, pages from a button beside the link", async ({
  page,
}) => {
  const guides = tree(page).getByRole("button", {
    name: "Guides",
    exact: true,
  });
  await expect(guides).toHaveAttribute("aria-expanded", "false");
  await expect(link(page, "Install")).toBeHidden();
  await guides.focus();
  await page.keyboard.press("Enter");
  await expect(guides).toHaveAttribute("aria-expanded", "true");
  await expect(link(page, "Install")).toBeVisible();
  await tree(page).getByRole("button", { name: "API pages" }).click();
  await expect(link(page, "Auth")).toBeVisible();
  // The title of a page goes to the page.
  await link(page, "API").click();
  await expect(page).toHaveURL(/#api$/);
  await accessibility(page, "nav");
  await overflow(page);
});

test("dragging reorders, moves into a group and back out", async ({ page }) => {
  // Above another page.
  await drag(page, "faq", "home", 0.1);
  await expect(outline(page)).toHaveText(
    "FAQ Home Guides(Install Deploy) API(Auth)",
  );
  await expect(log(page)).toContainText(
    '"move" {"id":"faq","parentId":null,"index":0}',
  );
  // Into a closed group, which opens.
  await drag(page, "faq", "guides", 0.5);
  await expect(outline(page)).toHaveText(
    "Home Guides(Install Deploy FAQ) API(Auth)",
  );
  await expect(link(page, "FAQ")).toBeVisible();
  // Below a page inside the group.
  await drag(page, "faq", "install", 0.9);
  await expect(outline(page)).toHaveText(
    "Home Guides(Install FAQ Deploy) API(Auth)",
  );
  // Under an open group's title is its first place.
  await drag(page, "deploy", "guides", 0.9);
  await expect(outline(page)).toHaveText(
    "Home Guides(Deploy Install FAQ) API(Auth)",
  );
  // Out again, above another top-level page.
  await drag(page, "install", "api", 0.1);
  await expect(outline(page)).toHaveText(
    "Home Guides(Deploy FAQ) Install API(Auth)",
  );
  await expect(status(page)).toHaveText("Moved Install, 3 of 4");
});

test("a page is never dropped into itself or its own pages", async ({
  page,
}) => {
  await tree(page).getByRole("button", { name: "Guides", exact: true }).click();
  await drag(page, "guides", "install", 0.5);
  await drag(page, "guides", "guides", 0.5);
  // Nor where it already is.
  await drag(page, "install", "deploy", 0.1);
  await expect(log(page)).toBeEmpty();
  await expect(outline(page)).toHaveText(START);
  await expect(tree(page).locator("[data-drop], [data-dragging]")).toHaveCount(
    0,
  );
});

test("Alt and the arrow keys move a page, and focus goes with it", async ({
  page,
}) => {
  const faq = link(page, "FAQ");
  await faq.focus();
  await page.keyboard.press("Alt+ArrowUp");
  await expect(outline(page)).toHaveText(
    "Home Guides(Install Deploy) FAQ API(Auth)",
  );
  await expect(faq).toBeFocused();
  // Into the page above it, which opens.
  await page.keyboard.press("Alt+ArrowRight");
  await expect(outline(page)).toHaveText(
    "Home Guides(Install Deploy FAQ) API(Auth)",
  );
  await expect(faq).toBeFocused();
  await expect(status(page)).toHaveText("Moved FAQ into Guides, 3 of 3");
  await page.keyboard.press("Alt+ArrowUp");
  await page.keyboard.press("Alt+ArrowLeft");
  await expect(outline(page)).toHaveText(
    "Home Guides(Install Deploy) FAQ API(Auth)",
  );
  await expect(faq).toBeFocused();
  // At the top there is nowhere further out, and the browser does not go back.
  await page.keyboard.press("Alt+ArrowLeft");
  await expect(faq).toBeFocused();
  await expect(log(page)).toHaveText(/("move".*\s*){4}$/);
});

test("in right-to-left text Alt+ArrowLeft moves a page in", async ({
  page,
}) => {
  await page.goto(`${base()}/?rtl`);
  await link(page, "FAQ").focus();
  await page.keyboard.press("Alt+ArrowLeft");
  await expect(outline(page)).toHaveText(
    "Home Guides(Install Deploy) API(Auth FAQ)",
  );
});

test("the row menu offers the moves that are possible", async ({ page }) => {
  await link(page, "Home").focus();
  await page.keyboard.press("Tab");
  const menu = tree(page).getByRole("button", { name: "Actions for Home" });
  await expect(menu).toBeFocused();
  await expect(menu).toHaveCSS("opacity", "1");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem")).toHaveText([
    "Rename",
    "Add page inside",
    "Move down",
    "Duplicate",
    "Delete",
  ]);
  // Edits, moves, the app's own actions and Delete, divided.
  await expect(page.getByRole("menu").getByRole("separator")).toHaveCount(3);
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await choose(page, "API", "Move into Guides");
  await expect(outline(page)).toHaveText(
    "Home Guides(Install Deploy API(Auth)) FAQ",
  );
  await expect(link(page, "API")).toBeFocused();
  await choose(page, "API", "Move out of Guides");
  await expect(outline(page)).toHaveText(START);
  await choose(page, "FAQ", "Duplicate");
  await expect(log(page)).toContainText('"duplicate" "faq"');
});

test("rename happens in the row: Enter saves, Escape and a blank do not", async ({
  page,
}) => {
  const field = tree(page).getByRole("textbox", { name: "Rename FAQ" });
  await choose(page, "FAQ", "Rename");
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("FAQ");
  // The label is selected, so typing replaces it.
  await page.keyboard.type("  Questions ");
  await page.keyboard.press("Enter");
  await expect(link(page, "Questions")).toBeFocused();
  await expect(log(page)).toHaveText('"rename" "faq" "Questions"');
  await expect(status(page)).toHaveText("Renamed to Questions");

  // By keyboard, and changed minds.
  await page.keyboard.press("F2");
  const again = tree(page).getByRole("textbox", { name: "Rename Questions" });
  await expect(again).toBeFocused();
  await page.keyboard.type("Nope");
  await page.keyboard.press("Escape");
  await expect(link(page, "Questions")).toBeFocused();
  await page.keyboard.press("F2");
  await expect(again).toBeFocused();
  await again.fill("   ");
  await page.keyboard.press("Enter");
  await expect(link(page, "Questions")).toBeVisible();
  await expect(log(page)).toHaveText('"rename" "faq" "Questions"');

  // Leaving the field saves, and focus stays where the person went.
  await page.keyboard.press("F2");
  await expect(again).toBeFocused();
  await again.fill("Help");
  await page.keyboard.press("Tab");
  await expect(link(page, "Help")).toBeVisible();
  await expect(link(page, "Help")).not.toBeFocused();
});

test("adding opens the parent, and deleting moves focus to a neighbour", async ({
  page,
}) => {
  await choose(page, "Guides", "Add page inside");
  await expect(link(page, "Untitled")).toBeVisible();
  await choose(page, "FAQ", "Delete");
  await expect(outline(page)).toHaveText(
    "Home Guides(Install Deploy Untitled) API(Auth)",
  );
  await expect(link(page, "API")).toBeFocused();
  await expect(status(page)).toHaveText("Deleted FAQ");
});

test("a move is announced when it shows, and not when the app refuses it", async ({
  page,
}) => {
  await page.goto(`${base()}/?slow`);
  await link(page, "FAQ").focus();
  await page.keyboard.press("Alt+ArrowUp");
  await expect(status(page)).toBeEmpty();
  await expect(status(page)).toHaveText("Moved FAQ, 3 of 4");
  await expect(link(page, "FAQ")).toBeFocused();
  await page.goto(`${base()}/?refuse`);
  await link(page, "FAQ").focus();
  await page.keyboard.press("Alt+ArrowUp");
  await expect(log(page)).toContainText('"move"');
  await expect(status(page)).toBeEmpty();
  await expect(outline(page)).toHaveText(START);
  // Nor when something else changes its place later.
  await page.getByRole("button", { name: "Remove Home" }).click();
  await expect(outline(page)).toHaveText(
    "Guides(Install Deploy) API(Auth) FAQ",
  );
  await expect(status(page)).toBeEmpty();
});
