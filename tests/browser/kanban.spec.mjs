// Kanban (#321) in the built playground: roles and names, keyboard movement,
// collapse, empty columns, layouts, focus, surface presets, dark and inverse.
//
// The fixture is previews/KanbanPreview.tsx. It must render, in order:
//  1. "Agent board" (layout scroll) with four columns:
//     - Ready to claim: "Add search to GitDocs" (onSelect, eyebrow
//       "GD-61 · GitDocs", badge "Gates 2/3", a "Claim" action) and
//       "Fix table export" (href "#gd-62" and an onSelect, which href
//       overrides).
//     - In progress: a long title starting "Migrate every legacy billing
//       export" with six badges and meta "Ana · moved 10:40", then
//       "Write release notes" (onSelect).
//     - Blocked: no items, default empty content.
//     - Done: collapsed, summary "3 delivered", a Show / Collapse toggle,
//       items "Ship onboarding", "Ship billing", "Ship search" (onSelect).
//     Under it a role="status" line: "Opened <title>" when a title is chosen,
//     "Claimed GD-61" when Claim is pressed.
//  2. "Stacked board" (layout stack), two columns.
//  3. "Inverse board" inside a Section with tone="inverse".
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { accessibility, contrast, overflow } from "../support/preview.mjs";

const { components } = JSON.parse(
  await readFile(new URL("../../catalog.json", import.meta.url), "utf8"),
);
const component = components.find((entry) => entry.export === "Kanban");

async function open(page, { theme = "light", width = 1280 } = {}) {
  expect(component, "catalog entry for Kanban").toBeTruthy();
  await page.setViewportSize({ width, height: 900 });
  await page.goto("/?" + new URLSearchParams({ component: "Kanban", theme }));
  const root = page.locator('[data-mortar-preview="Kanban"]');
  const board = root.getByRole("region", { name: "Agent board", exact: true });
  await expect(board).toBeVisible();
  return { root, board };
}

const column = (board, name) =>
  board.getByRole("region", { name: new RegExp(`^${name}\\b`) });

const boxes = (locator) =>
  locator.evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, right: r.right, bottom: r.bottom };
    }),
  );

test("the board is a named region of named column sections with one list each", async ({
  page,
}) => {
  const { board } = await open(page);
  const columns = board.getByRole("region");
  await expect(columns).toHaveCount(4);
  for (const name of ["Ready to claim", "In progress", "Blocked", "Done"])
    await expect(column(board, name)).toBeVisible();
  // Column titles are h3 by default, with the count beside the title.
  await expect(
    board.getByRole("heading", { level: 3, name: /^Ready to claim\b.*2/ }),
  ).toBeVisible();
  const ready = column(board, "Ready to claim");
  await expect(ready.getByRole("list")).toHaveCount(1);
  await expect(ready.getByRole("listitem")).toHaveCount(2);
});

test("an item's title is its one button or link; actions sit beside it", async ({
  page,
}) => {
  const { root, board } = await open(page);
  const item = column(board, "Ready to claim").getByRole("listitem").first();
  await expect(item.getByText("GD-61 · GitDocs")).toBeVisible();
  await expect(item.getByText("Gates 2/3")).toBeVisible();
  const title = item.getByRole("button", { name: "Add search to GitDocs" });
  const claim = item.getByRole("button", { name: "Claim" });
  await expect(item.getByRole("button")).toHaveCount(2);
  // The action is not inside the title control.
  expect(
    await title.evaluate(
      (el, claimText) => el.textContent.includes(claimText),
      "Claim",
    ),
  ).toBe(false);
  await title.click();
  await expect(root.getByRole("status")).toHaveText(
    "Opened Add search to GitDocs",
  );
  await claim.click();
  await expect(root.getByRole("status")).toHaveText("Claimed GD-61");
  const link = column(board, "Ready to claim").getByRole("link", {
    name: "Fix table export",
  });
  await expect(link).toHaveAttribute("href", "#gd-62");
  // The fixture also gives this item onSelect: href wins, so it is ignored.
  await link.click();
  await expect(page).toHaveURL(/#gd-62$/);
  await expect(root.getByRole("status")).toHaveText("Claimed GD-61");
});

test("Tab reaches every item's title and then its actions, in reading order", async ({
  page,
}) => {
  const { board } = await open(page);
  const ready = column(board, "Ready to claim");
  await ready.getByRole("button", { name: "Add search to GitDocs" }).focus();
  await page.keyboard.press("Tab");
  await expect(ready.getByRole("button", { name: "Claim" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    ready.getByRole("link", { name: "Fix table export" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  // Next column's first title: every title stays in the tab order.
  await expect(
    column(board, "In progress").getByRole("button", {
      name: /^Migrate every legacy billing export/,
    }),
  ).toBeFocused();
});

test("Arrow Up and Down move within a column; Home and End go to its ends", async ({
  page,
}) => {
  const { board } = await open(page);
  const ready = column(board, "Ready to claim");
  const first = ready.getByRole("button", { name: "Add search to GitDocs" });
  const second = ready.getByRole("link", { name: "Fix table export" });
  await first.focus();
  await page.keyboard.press("ArrowDown");
  await expect(second).toBeFocused();
  // At the end of the column focus stays put (no wrap).
  await page.keyboard.press("ArrowDown");
  await expect(second).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(first).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(first).toBeFocused();
  await page.keyboard.press("End");
  await expect(second).toBeFocused();
  await page.keyboard.press("Home");
  await expect(first).toBeFocused();
  // Arrow keys move focus, not the page.
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("Arrow Left and Right move to the same position in the next column, skipping empty and collapsed ones", async ({
  page,
}) => {
  const { board } = await open(page);
  const ready = column(board, "Ready to claim");
  const progress = column(board, "In progress");
  const done = column(board, "Done");
  await ready.getByRole("link", { name: "Fix table export" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(
    progress.getByRole("button", { name: "Write release notes" }),
  ).toBeFocused();
  // Blocked is empty and Done is collapsed: there is nowhere further right.
  await page.keyboard.press("ArrowRight");
  await expect(
    progress.getByRole("button", { name: "Write release notes" }),
  ).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(
    ready.getByRole("link", { name: "Fix table export" }),
  ).toBeFocused();
  // At the first column focus stays put (no wrap).
  await page.keyboard.press("ArrowLeft");
  await expect(
    ready.getByRole("link", { name: "Fix table export" }),
  ).toBeFocused();

  // Expanded, Done joins the movement. A position past the end of a shorter
  // column lands on its last item.
  await done.getByRole("button", { name: "Show Done" }).click();
  await done.getByRole("button", { name: "Ship search" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(
    progress.getByRole("button", { name: "Write release notes" }),
  ).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(
    done.getByRole("button", { name: "Ship billing" }),
  ).toBeFocused();
});

test("arrow keys on an action leave focus on the action", async ({ page }) => {
  const { board } = await open(page);
  const claim = column(board, "Ready to claim").getByRole("button", {
    name: "Claim",
  });
  await claim.focus();
  for (const key of ["ArrowDown", "ArrowRight", "End"]) {
    await page.keyboard.press(key);
    await expect(claim).toBeFocused();
  }
});

test("a collapsed column shows its summary; Show expands it and Collapse folds it", async ({
  page,
}) => {
  const { board } = await open(page);
  const done = column(board, "Done");
  const show = done.getByRole("button", { name: "Show Done" });
  await expect(show).toHaveAttribute("aria-expanded", "false");
  const list = page.locator(`#${await show.getAttribute("aria-controls")}`);
  await expect(list).toBeHidden();
  await expect(done.getByText("3 delivered")).toBeVisible();
  await expect(done.getByRole("listitem")).toHaveCount(0);

  await show.click();
  const collapse = done.getByRole("button", { name: "Collapse Done" });
  await expect(collapse).toHaveAttribute("aria-expanded", "true");
  await expect(collapse).toBeFocused();
  await expect(list).toBeVisible();
  await expect(list.getByRole("listitem")).toHaveCount(3);
  await expect(done.getByText("3 delivered")).toBeHidden();

  await page.keyboard.press("Enter");
  await expect(done.getByRole("button", { name: "Show Done" })).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  await expect(list).toBeHidden();
});

test("an empty column says so quietly", async ({ page }) => {
  const { board } = await open(page);
  const blocked = column(board, "Blocked");
  await expect(blocked.getByText("Nothing here")).toBeVisible();
  await expect(blocked.getByRole("listitem")).toHaveCount(0);
  await expect(
    board.getByRole("heading", { name: /^Blocked\b.*0/ }),
  ).toBeVisible();
});

test("long titles and many badges wrap inside the card", async ({ page }) => {
  const { board } = await open(page);
  const item = column(board, "In progress").getByRole("listitem").first();
  await expect(item.getByText("Ana · moved 10:40")).toBeVisible();
  const card = await item.boundingBox();
  for (const part of await boxes(
    item.locator("button, .m-badge, .m-kanban-meta"),
  )) {
    expect(part.x).toBeGreaterThanOrEqual(card.x - 0.5);
    expect(part.right).toBeLessThanOrEqual(card.x + card.width + 0.5);
  }
  // Six badges cannot fit on one line of a column: they wrap, not clip.
  const badgeRows = new Set(
    (await boxes(item.locator(".m-badge"))).map((b) => Math.round(b.y)),
  );
  expect(badgeRows.size).toBeGreaterThan(1);
});

test("scroll layout keeps columns side by side and scrolls the board, not the page", async ({
  page,
}) => {
  for (const width of [1280, 800]) {
    const { board } = await open(page, { width });
    const tops = (await boxes(board.getByRole("region"))).map((b) =>
      Math.round(b.y),
    );
    expect(new Set(tops).size, `one row at ${width}px`).toBe(1);
    await overflow(page);
  }
  // At 800px the four columns do not fit, so the board scrolls sideways and
  // keyboard focus brings an off-screen column into view.
  const { board } = await open(page, { width: 800 });
  const scrolls = await board.evaluate((el) =>
    [el, ...el.querySelectorAll("*")].some(
      (node) =>
        node.scrollWidth > node.clientWidth + 1 &&
        /auto|scroll/.test(getComputedStyle(node).overflowX),
    ),
  );
  expect(scrolls).toBe(true);
  const done = column(board, "Done");
  const show = done.getByRole("button", { name: "Show Done" });
  await show.focus();
  await expect(show).toBeInViewport();
});

test("scroll layout stacks the columns on a phone", async ({ page }) => {
  const { board } = await open(page, { width: 390 });
  const columns = await boxes(board.getByRole("region"));
  expect(columns).toHaveLength(4);
  for (let i = 1; i < columns.length; i++) {
    expect(Math.round(columns[i].x)).toBe(Math.round(columns[0].x));
    expect(columns[i].y).toBeGreaterThanOrEqual(columns[i - 1].bottom - 0.5);
  }
  await overflow(page);
});

test("stack layout stacks the columns at any width", async ({ page }) => {
  const { root } = await open(page);
  const stacked = root.getByRole("region", {
    name: "Stacked board",
    exact: true,
  });
  const columns = await boxes(stacked.getByRole("region"));
  expect(columns).toHaveLength(2);
  expect(Math.round(columns[1].x)).toBe(Math.round(columns[0].x));
  expect(columns[1].y).toBeGreaterThanOrEqual(columns[0].bottom - 0.5);
});

test("a focused title and toggle show a visible focus ring", async ({
  page,
}) => {
  const { board } = await open(page);
  const ring = (locator) =>
    locator.evaluate((el) => {
      const s = getComputedStyle(el);
      return (
        (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) ||
        s.boxShadow !== "none"
      );
    });
  const title = column(board, "Ready to claim").getByRole("button", {
    name: "Add search to GitDocs",
  });
  await title.focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowUp");
  await expect(title).toBeFocused();
  expect(await ring(title)).toBe(true);
  const show = column(board, "Done").getByRole("button", { name: "Show Done" });
  await show.focus();
  expect(await ring(show)).toBe(true);
});

for (const surface of ["bordered", "raised", "flat"])
  test(`cards follow the brand's ${surface} surface like Card`, async ({
    page,
  }) => {
    const { root, board } = await open(page);
    const look = await root.evaluate((el, surface) => {
      el.setAttribute("data-mortar-surface", surface);
      const reference = document.createElement("div");
      reference.className = "m-card";
      el.append(reference);
      const pick = (node) => {
        const s = getComputedStyle(node);
        return [
          s.borderTopWidth,
          s.borderTopColor,
          s.backgroundColor,
          s.boxShadow,
        ];
      };
      // The list item is the card, as in GridList.
      const card = el.querySelector('[data-m-component="Kanban"] li');
      const result = { card: pick(card), reference: pick(reference) };
      reference.remove();
      return result;
    }, surface);
    expect(look.card).toEqual(look.reference);
    await expect(board).toBeVisible();
  });

for (const theme of ["light", "dark"])
  test(`the board passes axe, collapsed and expanded (${theme})`, async ({
    page,
  }) => {
    const { root, board } = await open(page, { theme });
    await accessibility(page, '[data-mortar-preview="Kanban"]');
    await column(board, "Done")
      .getByRole("button", { name: "Show Done" })
      .click();
    await accessibility(page, '[data-mortar-preview="Kanban"]');
    await expect(root.getByText("Nothing here")).toBeVisible();
  });

for (const theme of ["light", "dark"])
  test(`cards on the inverse surface stay legible (${theme})`, async ({
    page,
  }) => {
    const { root } = await open(page, { theme });
    const inverse = root.getByRole("region", {
      name: "Inverse board",
      exact: true,
    });
    await expect(inverse).toBeVisible();
    await expect(
      inverse.locator("xpath=ancestor::*[@data-tone='inverse']").first(),
    ).toBeAttached();
    const pairs = await inverse.locator("li").evaluateAll((items) =>
      items.map((li) => {
        const title = li.querySelector(".m-kanban-title") ?? li;
        return [
          getComputedStyle(title).color,
          getComputedStyle(li).backgroundColor,
        ];
      }),
    );
    expect(pairs.length).toBeGreaterThan(0);
    for (const [ink, paper] of pairs)
      expect(contrast(ink, paper)).toBeGreaterThanOrEqual(4.5);
    await accessibility(page, '[data-mortar-preview="Kanban"]');
  });
