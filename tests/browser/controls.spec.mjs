// Behaviour regressions for the foundation controls, run against a small
// standalone app (tests/browser/fixtures/controls) so each case controls its
// own document: container themes and portals, focus after removal, busy
// buttons, live regions, tabs and hydration.
import { test, expect } from "@playwright/test";
import { useFixtureServer } from "../support/fixture-server.mjs";
import { tokenColor } from "../support/preview.mjs";

const base = useFixtureServer(test, "controls");
const open = (page, scenario) => page.goto(`${base()}/?case=${scenario}`);
const background = (locator) =>
  locator.evaluate((el) => getComputedStyle(el).backgroundColor);
const activeText = (page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    return el === document.body
      ? "<body>"
      : el?.getAttribute("aria-label") ||
          el?.textContent?.trim() ||
          el?.tagName;
  });

for (const appearance of ["dark", "light"])
  test(`portalled overlays keep a ${appearance} container's theme and focus ring`, async ({
    page,
  }) => {
    await open(page, `container-${appearance}`);
    const wrapper = page.locator("[data-mortar-appearance]:not(html)").first();
    await expect(wrapper).toHaveAttribute("data-mortar-appearance", appearance);
    const surface = await tokenColor(page, "--m-surface", wrapper);
    // The document is the other appearance, so inheriting it would show.
    expect(surface).not.toBe(
      await tokenColor(page, "--m-surface", page.locator("html")),
    );

    const trigger = page.getByRole("button", { name: "Actions" });
    await trigger.focus();
    await page.keyboard.press("ArrowDown");
    const menu = page.getByRole("menu");
    await expect(menu).toBeVisible();
    expect(await background(menu)).toBe(surface);
    // Overlays render outside the wrapper but inside a matching theme scope.
    expect(await menu.evaluate((el) => !!el.closest("[data-mortar]"))).toBe(
      true,
    );
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: /Owner/ }).click();
    const listbox = page.getByRole("listbox");
    await expect(listbox).toBeVisible();
    expect(await background(listbox)).toBe(surface);
    await page.keyboard.press("Escape");

    const opener = page.getByRole("button", { name: "Open dialog" });
    await opener.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    expect(await background(dialog.locator(".m-dialog-panel"))).toBe(surface);
    // The kit focus ring needs a [data-mortar] ancestor.
    await page.keyboard.press("Tab");
    const ring = await page.evaluate(() => {
      const s = getComputedStyle(document.activeElement);
      return [s.outlineStyle, s.outlineColor];
    });
    expect(ring[0]).toBe("solid");
    expect(ring[1]).toBe(await tokenColor(page, "--m-focus", wrapper));
  });

test('with portal="contained" a command palette opens inside the container and keeps its keyboard', async ({
  page,
}) => {
  await open(page, "contained-palette");
  const widget = page.getByTestId("widget");
  const trigger = page.getByRole("button", { name: "Search pages" });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Jump to a page" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute("data-portal", "contained");
  expect(
    await dialog.evaluate(
      (el) =>
        !!el.closest(".m-overlay-host") && !!el.closest("[data-testid=widget]"),
    ),
  ).toBe(true);
  // The field has focus and is styled by the kit, inside the widget.
  const field = dialog.getByRole("combobox", { name: "Jump to a page" });
  await expect(field).toBeFocused();
  const panel = dialog.locator(".m-palette");
  expect(await background(panel)).toBe(
    await tokenColor(
      page,
      "--m-surface",
      widget.locator("[data-mortar]").first(),
    ),
  );
  // One focus ring, on the field's row: the field itself draws none.
  const outline = (locator) =>
    locator.evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(await outline(dialog.locator(".m-palette-input"))).toBe("solid");
  expect(await outline(field)).toBe("none");
  // Typing narrows the list; Enter opens the first match and closes it.
  await field.fill("ho");
  await expect(dialog.getByRole("option")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByLabel("Chosen page")).toHaveText("Hours");
  await expect(trigger).toBeFocused();
  // Escape closes it too, with focus back on the trigger.
  await trigger.click();
  await expect(
    page.getByRole("dialog", { name: "Jump to a page" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("a contained modal stays inside the widget and leaves host controls usable", async ({
  page,
}) => {
  await open(page, "contained-modal");
  const widget = page.getByTestId("widget");
  const hostAction = page.locator("#host-action");
  await expect(hostAction).toBeVisible();
  // A live region beside the widget's content, as a toaster would be.
  await page.getByRole("button", { name: "Customise item" }).evaluate((el) => {
    const region = document.createElement("div");
    region.id = "widget-live";
    region.setAttribute("aria-live", "polite");
    el.parentElement.append(region);
  });

  await page.getByRole("button", { name: "Customise item" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute("data-portal", "contained");

  // The dialog lives under the widget overlay host, not the document body root.
  expect(
    await dialog.evaluate(
      (el) =>
        !!el.closest(".m-overlay-host") && !!el.closest("[data-testid=widget]"),
    ),
  ).toBe(true);
  expect(
    await dialog.evaluate(
      (el) => el.parentElement?.id === "headlessui-portal-root",
    ),
  ).toBe(false);

  const widgetBox = await widget.boundingBox();
  const dialogBox = await dialog.boundingBox();
  expect(widgetBox).toBeTruthy();
  expect(dialogBox).toBeTruthy();
  expect(dialogBox.x).toBeGreaterThanOrEqual(widgetBox.x - 1);
  expect(dialogBox.y).toBeGreaterThanOrEqual(widgetBox.y - 1);
  expect(dialogBox.x + dialogBox.width).toBeLessThanOrEqual(
    widgetBox.x + widgetBox.width + 1,
  );
  expect(dialogBox.y + dialogBox.height).toBeLessThanOrEqual(
    widgetBox.y + widgetBox.height + 1,
  );

  // The widget's own content leaves the accessibility tree while the modal
  // is open; the page outside the widget does not.
  await expect(
    page.getByRole("button", { name: "Customise item" }),
  ).toHaveCount(0);
  expect(
    await hostAction.evaluate((el) => el.closest("[aria-hidden]") === null),
  ).toBe(true);
  // The live region inside the widget stays exposed, beside the hidden button.
  expect(
    await page
      .locator("#widget-live")
      .evaluate((el) => el.closest("[aria-hidden]") === null),
  ).toBe(true);

  // Host controls outside the widget stay clickable while the modal is open.
  await hostAction.click();
  await expect(dialog).toBeVisible();
  await expect(hostAction).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Customise item" }),
  ).toBeFocused();
});

test('with portal="contained" a navigation flyout opens inside the container, under its button', async ({
  page,
}) => {
  await open(page, "contained-flyout");
  const trigger = page.getByRole("button", { name: "Storefront" });
  await trigger.click();
  const hours = page.getByRole("link", { name: "Hours" });
  await expect(hours).toBeVisible();
  // Inside the ThemeProvider wrapper, not in an element at the end of the body.
  expect(
    await hours.evaluate(
      (link) => !!link.closest('[data-m-component="ThemeProvider"]'),
    ),
  ).toBe(true);
  const [button, panel] = await Promise.all([
    trigger.boundingBox(),
    page.locator(".m-flyout-panel").boundingBox(),
  ]);
  expect(panel.y).toBeGreaterThanOrEqual(button.y + button.height - 1);
  await page.keyboard.press("Escape");
  await expect(hours).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('with portal="contained" a flyout opened again after it closed still opens inside the container', async ({
  page,
}) => {
  await open(page, "contained-flyout");
  const trigger = page.getByRole("button", { name: "Storefront" });
  const hours = page.getByRole("link", { name: "Hours" });
  // Headless UI removes an emptied portal target; the host must stay put.
  for (const round of [1, 2, 3]) {
    await trigger.click();
    await expect(hours).toBeVisible();
    expect(
      await hours.evaluate(
        (link) => !!link.closest('[data-m-component="ThemeProvider"]'),
      ),
      `open ${round}`,
    ).toBe(true);
    await page.keyboard.press("Escape");
    await expect(hours).toBeHidden();
  }
  await expect(
    page.locator('[data-m-component="ThemeProvider"] > .m-overlay-host'),
  ).toHaveCount(1);
});

test("an AppShell's links scroll while its footer stays in view", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await open(page, "app-shell-long");
  const footer = page.locator(".m-sidebar .m-user");
  await expect(footer).toBeVisible();
  const box = await footer.boundingBox();
  expect(box.y + box.height).toBeLessThanOrEqual(600);
  const nav = page.getByRole("navigation", { name: "Primary" });
  expect(
    await nav.evaluate(
      (element) => element.scrollHeight > element.clientHeight,
    ),
  ).toBe(true);
  await page.getByRole("link", { name: "Page 28" }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("link", { name: "Page 28" })).toBeInViewport();
  await expect(footer).toBeInViewport();
});

test("on a phone an AppShell shows a menu icon and its logo, and the drawer closes from an icon", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await open(page, "app-shell-long");
  const menu = page.getByRole("button", { name: "Open navigation" });
  await expect(menu).toBeVisible();
  await expect(menu.locator("svg")).toHaveCount(1);
  await expect(page.getByRole("link", { name: "Kitchen" })).toBeVisible();
  await menu.click();
  const drawer = page.getByRole("dialog", { name: "Kitchen" });
  await expect(drawer).toBeVisible();
  const close = drawer.getByRole("button", { name: "Close navigation" });
  await expect(close.locator("svg")).toHaveCount(1);
  // The close button sits beside the brand card, which names the drawer.
  const [card, closeBox] = await Promise.all([
    drawer.locator(".m-workspace").boundingBox(),
    close.boundingBox(),
  ]);
  expect(closeBox.x).toBeGreaterThanOrEqual(card.x + card.width);
  expect(closeBox.y).toBeLessThan(card.y + card.height);
  expect(closeBox.y + closeBox.height).toBeGreaterThan(card.y);
  await expect(drawer.locator(".m-user")).toBeInViewport();
  await close.click();
  await expect(drawer).toBeHidden();
  await expect(menu).toBeFocused();
});

test("AppShell groups collapse from their titles and toned counts keep their colour", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "app-shell-tools");
  const nav = page.getByRole("navigation", { name: "Primary" });
  const title = nav.getByRole("button", { name: "Storefront" });
  await expect(title).toHaveAttribute("aria-expanded", "true");
  await expect(nav.getByRole("link", { name: "Hours" })).toBeVisible();
  await title.click();
  await expect(title).toHaveAttribute("aria-expanded", "false");
  await expect(nav.getByRole("link", { name: "Hours" })).toBeHidden();
  await expect(nav.getByRole("group", { name: "Storefront" })).toBeVisible();
  await title.press("Enter");
  await expect(nav.getByRole("link", { name: "Hours" })).toBeVisible();
  // The danger count stays red on the current link, not the current pill's colours.
  const count = nav
    .getByRole("link", { name: /Orders/ })
    .locator(".m-nav-count");
  const [badge, danger] = await count.evaluate((el) => {
    const probe = document.createElement("span");
    probe.style.backgroundColor = "var(--m-danger)";
    el.append(probe);
    const out = [
      getComputedStyle(el).backgroundColor,
      getComputedStyle(probe).backgroundColor,
    ];
    probe.remove();
    return out;
  });
  expect(badge).toBe(danger);
});

test("AppShell search opens from its field and from Cmd/Ctrl+K, and shows its name in the rail", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "app-shell-tools");
  const opened = page
    .getByRole("status", { name: "Searches opened" })
    .or(page.getByLabel("Searches opened"));
  const field = page.locator(".m-sidebar-search");
  await expect(field).toHaveAccessibleName(/Search/);
  await expect(page.locator(".tools-callout")).toBeVisible();
  await field.click();
  await expect(opened).toHaveText("1");
  await page.locator("main").click();
  await page.keyboard.press("ControlOrMeta+k");
  await expect(opened).toHaveText("2");
  // The rail: an icon whose name shows beside it on hover; the callout is hidden.
  await page.getByRole("button", { name: "Collapse navigation" }).click();
  await expect(page.locator(".tools-callout")).toBeHidden();
  await field.hover();
  const label = field.locator(".m-search-label");
  await expect(label).toBeVisible();
  const [box, tip] = await Promise.all([
    field.boundingBox(),
    label.boundingBox(),
  ]);
  expect(tip.x).toBeGreaterThanOrEqual(box.x + box.width - 1);
});

test("AppShell's brand row opens its menu, and the rail keeps only the mark", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "app-shell-tools");
  const brand = page.getByRole("button", { name: "Switch location" });
  await expect(brand).toContainText("Kitchen");
  await brand.click();
  const menu = page.getByRole("menu");
  await expect(menu).toContainText("Locations");
  await page.getByRole("menuitem", { name: /Kitchen West/ }).click();
  await expect(page).toHaveURL(/#kitchen-west$/);
  await page.getByRole("button", { name: "Collapse navigation" }).click();
  const [box, mark] = await Promise.all([
    brand.boundingBox(),
    brand.locator(":is(.m-mark, .m-logo)").boundingBox(),
  ]);
  expect(box.width).toBeLessThanOrEqual(52);
  expect(mark.width).toBeGreaterThan(0);
  await expect(brand.locator(".m-workspace-switch")).toBeHidden();
});

test("a Dropdown with its own trigger opens above a sidebar footer", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "app-shell-tools");
  const trigger = page.getByRole("button", { name: "Account" });
  await expect(trigger).toContainText("Owner");
  await trigger.click();
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  const [t, m] = await Promise.all([trigger.boundingBox(), menu.boundingBox()]);
  expect(m.y + m.height).toBeLessThanOrEqual(t.y + 1);
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page.getByLabel("Account choice")).toHaveText("signed out");
  await expect(menu).toBeHidden();
});

test("a contained bottom sheet fills the widget's width and a confirmation opens over it", async ({
  page,
}) => {
  await open(page, "contained-sheet");
  const widget = page.getByTestId("widget");
  const opener = page.getByRole("button", { name: "View basket" });
  await opener.click();
  const sheet = page.getByRole("dialog", { name: "Your order" });
  await expect(sheet).toBeVisible();
  await expect(sheet).toHaveAttribute("data-portal", "contained");
  await expect(sheet).toHaveAttribute("data-m-component", "SlideOver");
  const panel = sheet.locator(".m-slide-over");
  await expect(panel).toHaveAttribute("data-side", "bottom");
  // The header slot sits in the header, under the title row.
  await expect(
    panel.locator("header").getByTestId("sheet-header"),
  ).toBeVisible();

  // closeLabel names the close button.
  await expect(
    panel.getByRole("button", { name: "Close order", exact: true }),
  ).toBeVisible();
  await expect(panel.getByRole("button", { name: "Close panel" })).toHaveCount(
    0,
  );
  // A narrow bottom sheet (360px here) hides its subtitle and keeps the
  // title; a wide one shows it.
  const subtitle = panel.getByText("Bella Napoli, Leeds");
  await expect(
    panel.getByRole("heading", { name: "Your order" }),
  ).toBeVisible();
  await expect(subtitle).toBeHidden();
  await widget.evaluate((el) => (el.style.width = "600px"));
  await expect(subtitle).toBeVisible();
  await widget.evaluate((el) => (el.style.width = "360px"));
  await expect(subtitle).toBeHidden();

  // Anchored to the widget's bottom edge across its width, 80% of its height.
  const [frame, box] = await Promise.all([
    widget.boundingBox(),
    panel.boundingBox(),
  ]);
  const inner = { width: frame.width - 2, height: frame.height - 2 };
  expect(Math.abs(box.width - inner.width)).toBeLessThanOrEqual(1);
  expect(
    Math.abs(box.y + box.height - (frame.y + frame.height - 1)),
  ).toBeLessThanOrEqual(1);
  expect(Math.abs(box.height - inner.height * 0.8)).toBeLessThanOrEqual(1);

  // A contained confirmation opens over the sheet and takes the keyboard.
  const clear = sheet.getByRole("button", { name: "Clear basket" });
  await clear.click();
  const confirm = page.getByRole("dialog", { name: "Clear your basket?" });
  await expect(confirm).toBeVisible();
  await expect(confirm).toHaveAttribute("data-portal", "contained");
  await expect(confirm).toHaveAttribute("data-m-component", "ConfirmDialog");
  expect(
    await confirm.evaluate(
      (el) =>
        !!el.closest(".m-overlay-host") && !!el.closest("[data-testid=widget]"),
    ),
  ).toBe(true);
  await expect(confirm.getByRole("button", { name: "Cancel" })).toBeFocused();
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press("Tab");
    expect(
      await confirm.evaluate((el) => el.contains(document.activeElement)),
    ).toBe(true);
  }
  // Escape closes only the confirmation; focus returns to its opener.
  await page.keyboard.press("Escape");
  await expect(confirm).toHaveCount(0);
  await expect(sheet).toBeVisible();
  await expect(clear).toBeFocused();

  await clear.click();
  await confirm.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(page.getByLabel("Basket state")).toHaveText("cleared");
  await expect(sheet).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test('a sheet with padding="none" leaves layout and scrolling to its content', async ({
  page,
}) => {
  await open(page, "sheet-panes");
  const widget = page.getByTestId("widget");
  await page.getByRole("button", { name: "Open menu" }).click();
  const panel = page.getByRole("dialog").locator(".m-slide-over");
  await expect(panel).toHaveAttribute("data-padding", "none");
  const body = panel.locator(".m-slide-over-body");
  expect(
    await body.evaluate((el) => {
      const style = getComputedStyle(el);
      return [style.paddingTop, style.paddingBottom, style.overflowY];
    }),
  ).toEqual(["0px", "0px", "hidden"]);
  // The panes fill the body and each scrolls on its own.
  const [bodyBox, panesBox] = await Promise.all([
    body.boundingBox(),
    page.getByTestId("panes").boundingBox(),
  ]);
  expect(panesBox).toEqual(bodyBox);
  const menu = page.getByTestId("menu");
  const order = page.getByTestId("order");
  await menu.evaluate((el) => (el.scrollTop = 200));
  expect(await menu.evaluate((el) => el.scrollTop)).toBe(200);
  expect(await order.evaluate((el) => el.scrollTop)).toBe(0);
  expect(await body.evaluate((el) => el.scrollTop)).toBe(0);

  // headerActions sits on the title row, between the title and Close, with
  // the header slot on its own row below.
  const title = panel.getByRole("heading", { name: "Bella Napoli" });
  const search = panel.getByRole("searchbox", { name: "Search the menu" });
  // closeVariant="labelled": an outlined 44px button with its label shown.
  const close = panel.getByRole("button", { name: "Close", exact: true });
  await expect(close).toHaveText("Close");
  expect(
    await close.evaluate((el) => {
      const style = getComputedStyle(el);
      return [el.offsetHeight, style.borderTopWidth, style.borderTopStyle];
    }),
  ).toEqual([44, "1px", "solid"]);
  await expect(close.locator("svg")).toBeVisible();
  const slot = panel.getByTestId("sheet-header");
  const centre = (box) => box.y + box.height / 2;
  let [t, s, c, h] = await Promise.all(
    [title, search, close, slot].map((l) => l.boundingBox()),
  );
  expect(s.x).toBeGreaterThan(t.x + t.width - 1);
  expect(c.x).toBeGreaterThan(s.x + s.width - 1);
  expect(centre(s)).toBeLessThan(c.y + c.height);
  expect(centre(s)).toBeGreaterThan(c.y);
  expect(h.y).toBeGreaterThan(s.y + s.height - 1);
  // The keyboard reaches the search field first, then Close.
  await expect(search).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();

  // In a narrow header the actions take their own row under the title and
  // close button, above the header slot.
  await widget.evaluate((el) => (el.style.width = "360px"));
  await expect
    .poll(async () => (await search.boundingBox()).y)
    .toBeGreaterThan(t.y + t.height - 1);
  [t, s, c, h] = await Promise.all(
    [title, search, close, slot].map((l) => l.boundingBox()),
  );
  expect(s.y).toBeGreaterThan(c.y + c.height - 1);
  expect(h.y).toBeGreaterThan(s.y + s.height - 1);
  expect(Math.abs(c.y - t.y)).toBeLessThan(c.height);
});

test("the ordering variants match their measurements", async ({ page }) => {
  await open(page, "ordering-variants");
  const css = (locator, ...props) =>
    locator.evaluate(
      (el, names) => names.map((name) => getComputedStyle(el)[name]),
      props,
    );
  const accent = await page.getByTestId("widget").evaluate((el) => {
    const probe = document.createElement("span");
    probe.style.backgroundColor = "var(--m-accent)";
    el.append(probe);
    const colour = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return colour;
  });

  // Tabs countTone="accent".
  const tabCount = page
    .getByRole("tab", { name: /Pizza/ })
    .locator(".m-tab-count");
  expect(
    await css(
      tabCount,
      "backgroundColor",
      "height",
      "borderTopLeftRadius",
      "fontWeight",
    ),
  ).toEqual([accent, "22px", "6px", "700"]);

  // MenuList density="compact".
  const menu = page.getByRole("group", { name: "Menu" });
  const add = menu.getByRole("button", { name: /^Add Margherita/ });
  // Tags come first on the one summary line, so they are read and seen.
  await expect(add).toHaveAccessibleName(
    /Contains gluten, Contains milk · Tomato.*£9\.50.*820 kcal.*2 in basket/,
  );
  const summary = add.locator(".m-menu-list-summary");
  expect(await css(summary, "whiteSpace", "textOverflow", "fontSize")).toEqual([
    "nowrap",
    "ellipsis",
    "12px",
  ]);
  expect(await summary.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(
    true,
  );
  expect((await add.boundingBox()).height).toBeGreaterThanOrEqual(64);
  // The 420px menu is under 480px, so images="wide" drops the tile.
  const tile = add.locator(".m-menu-list-image");
  await expect(tile).toBeHidden();
  await page.getByTestId("widget").evaluate((el) => (el.style.width = "560px"));
  await expect(tile).toBeVisible();
  await expect(tile).toHaveText("M");
  const tileBox = await tile.boundingBox();
  expect([tileBox.width, tileBox.height]).toEqual([56, 56]);
  // The price is at the end, after the text.
  const [textBox, endBox, badgeBox] = await Promise.all([
    add.locator(".m-menu-list-text").boundingBox(),
    add.locator(".m-menu-list-end").boundingBox(),
    add.locator(".m-menu-list-quantity").boundingBox(),
  ]);
  expect(endBox.x).toBeGreaterThanOrEqual(textBox.x + textBox.width);
  expect(badgeBox.x).toBeGreaterThanOrEqual(endBox.x + endBox.width);
  expect(
    await css(
      add.locator(".m-menu-list-quantity"),
      "backgroundColor",
      "borderTopLeftRadius",
      "fontSize",
    ),
  ).toEqual([accent, "6px", "13px"]);
  // Details, then remove: outlined 44px squares as tall as the row.
  const details = menu.getByRole("button", { name: "Details, Margherita" });
  const remove = menu.getByRole("button", { name: "Remove one Margherita" });
  const [addBox, detailsBox, removeBox] = await Promise.all([
    add.boundingBox(),
    details.boundingBox(),
    remove.boundingBox(),
  ]);
  for (const box of [detailsBox, removeBox]) {
    expect(box.width).toBe(44);
    expect(box.height).toBe(addBox.height);
  }
  expect(detailsBox.x).toBeLessThan(removeBox.x);
  expect(await css(remove, "borderTopWidth")).toEqual(["1px"]);
  expect(
    await css(
      menu.getByRole("heading", { name: "Pizza" }),
      "textTransform",
      "fontSize",
      "position",
    ),
  ).toEqual(["uppercase", "12px", "sticky"]);

  // ShoppingCart stepper="start".
  const line = page.getByRole("list", { name: "Order" }).getByRole("listitem");
  const stepper = line.getByRole("group", { name: /^Quantity, / });
  const minus = stepper.getByRole("button", { name: /^Decrease/ });
  const [lineBox, stepBox, minusBox, nameBox, priceBox] = await Promise.all([
    line.boundingBox(),
    stepper.boundingBox(),
    minus.boundingBox(),
    line.locator(".m-cart-item-title").boundingBox(),
    line.locator(".m-product-price").boundingBox(),
  ]);
  expect([minusBox.width, minusBox.height]).toEqual([32, 44]);
  expect(await css(stepper, "borderTopWidth")).toEqual(["0px"]);
  expect(stepBox.x).toBeLessThan(nameBox.x);
  expect(nameBox.x + nameBox.width).toBeLessThanOrEqual(priceBox.x);
  expect(lineBox.height).toBeGreaterThanOrEqual(52);
  // Long name and meta stay on one line each.
  expect(nameBox.height).toBeLessThan(30);
  expect(
    await css(line.locator(".m-product-meta"), "whiteSpace", "fontSize"),
  ).toEqual(["nowrap", "12px"]);

  // SegmentedControl layout="fill".
  const segmented = page.getByRole("group", { name: "How you get it" });
  const [first, second, track, widget] = await Promise.all([
    segmented.getByRole("button", { name: "Collection" }).boundingBox(),
    segmented.getByRole("button", { name: "Delivery" }).boundingBox(),
    segmented.boundingBox(),
    page.getByTestId("widget").boundingBox(),
  ]);
  expect(first.height).toBe(40);
  expect(Math.abs(first.width - second.width)).toBeLessThanOrEqual(1);
  expect(track.width).toBe(widget.width - 32);

  // Compact price is 14px; the note under it stays 11px.
  expect(
    await css(add.locator(".m-menu-list-end .m-product-price"), "fontSize"),
  ).toEqual(["14px"]);
  expect(await css(add.locator(".m-menu-list-note"), "fontSize")).toEqual([
    "11px",
  ]);

  // Button size="xl": 56px, 16px bold, label and total at either end.
  const checkout = page.getByRole("button", { name: /Checkout/ });
  expect(
    await css(checkout, "height", "fontSize", "fontWeight", "paddingLeft"),
  ).toEqual(["56px", "16px", "700", "18px"]);
  const [checkoutBox, labelBox, totalBox] = await Promise.all([
    checkout.boundingBox(),
    checkout.getByText("Checkout").boundingBox(),
    checkout.getByText("£24.50").boundingBox(),
  ]);
  expect(labelBox.x - checkoutBox.x).toBeCloseTo(19, 0);
  expect(
    checkoutBox.x + checkoutBox.width - (totalBox.x + totalBox.width),
  ).toBeCloseTo(19, 0);

  // Input fieldSize="lg": a 44px field with 14px text.
  const field = page.getByRole("searchbox", { name: "Search the menu" });
  expect(
    (await page.locator(".m-input-group[data-size='lg']").boundingBox()).height,
  ).toBe(44);
  expect(await css(field, "fontSize")).toEqual(["14px"]);

  // Input labelHidden: named, but the label takes no room.
  const search = page.getByRole("searchbox", { name: "Search the menu" });
  await expect(search).toBeVisible();
  const label = page.locator("label", { hasText: "Search the menu" });
  expect((await label.boundingBox()).width).toBeLessThanOrEqual(1);
});

test("MenuList columns={2} is two columns only in a wide menu", async ({
  page,
}) => {
  await open(page, "menu-columns");
  const menu = page.getByRole("group", { name: "Menu" });
  await expect(menu).toHaveAttribute("data-columns", "2");
  const rows = menu.getByRole("listitem");
  const heading = menu.getByRole("heading", { name: "Pizza" });
  let [first, second, third, head, box] = await Promise.all([
    rows.nth(0).boundingBox(),
    rows.nth(1).boundingBox(),
    rows.nth(2).boundingBox(),
    heading.boundingBox(),
    menu.boundingBox(),
  ]);
  expect(second.y).toBe(first.y);
  expect(second.x).toBeGreaterThan(first.x + first.width);
  expect(third.x).toBe(first.x);
  expect(third.y).toBeGreaterThan(first.y);
  // The heading spans both columns and stays sticky.
  expect(head.width).toBe(box.width);
  expect(await heading.evaluate((el) => getComputedStyle(el).position)).toBe(
    "sticky",
  );
  // Below 720px of its own width it is one column.
  await page.getByTestId("widget").evaluate((el) => (el.style.width = "600px"));
  await expect
    .poll(async () => (await rows.nth(1).boundingBox()).x)
    .toBe(first.x);
  [first, second] = await Promise.all([
    rows.nth(0).boundingBox(),
    rows.nth(1).boundingBox(),
  ]);
  expect(second.y).toBeGreaterThan(first.y);
});

test('a contained sheet with size="full" covers the whole widget', async ({
  page,
}) => {
  await open(page, "contained-sheet-full");
  await page.getByRole("button", { name: "View basket" }).click();
  const panel = page.getByRole("dialog").locator(".m-slide-over");
  await expect(panel).toHaveAttribute("data-size", "full");
  const [frame, box] = await Promise.all([
    page.getByTestId("widget").boundingBox(),
    panel.boundingBox(),
  ]);
  expect(Math.abs(box.width - (frame.width - 2))).toBeLessThanOrEqual(1);
  expect(Math.abs(box.height - (frame.height - 2))).toBeLessThanOrEqual(1);
});

test("a nested provider without navigate keeps the outer router", async ({
  page,
}) => {
  await open(page, "navigation");
  const url = page.url();
  await page.getByRole("link", { name: "Next page" }).click();
  await expect(page.getByLabel("Routes")).toHaveText("/next");
  expect(page.url()).toBe(url);
});

test("a loading button keeps focus and ignores activation", async ({
  page,
}) => {
  await open(page, "loading");
  const save = page.getByRole("button", { name: "Save" });
  await save.focus();
  await page.keyboard.press("Enter");
  await expect(save).toHaveAttribute("aria-busy", "true");
  await expect(save).toHaveAttribute("aria-disabled", "true");
  await expect(save).toBeFocused();
  await page.keyboard.press("Enter");
  // Playwright refuses to click an aria-disabled button; a pointer still can.
  const box = await save.boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.getByLabel("Saves")).toHaveText("1");
  await expect(save).toBeFocused();
});

test("dismissing toasts moves focus to the next toast, then the region", async ({
  page,
}) => {
  await open(page, "toaster");
  const region = page.getByRole("region", { name: "Notifications" });
  await region.getByRole("button", { name: "Dismiss First toast" }).focus();
  await page.keyboard.press("Enter");
  await expect(region.getByText("First toast")).toHaveCount(0);
  expect(await activeText(page)).toBe("Dismiss Second toast");
  await page.keyboard.press("Enter");
  await expect(region.getByText("Second toast")).toHaveCount(0);
  await expect(region).toBeFocused();
});

test("new toasts are announced once through persistent regions", async ({
  page,
}) => {
  await open(page, "toaster");
  const region = page.getByRole("region", { name: "Notifications" });
  await expect(region.locator("[aria-live]")).toHaveCount(0);
  await expect(region.locator("li[role]")).toHaveCount(0);
  const status = region.getByRole("status");
  const alert = region.getByRole("alert");
  await expect(status).toHaveText("");
  await page.getByRole("button", { name: "Add polite" }).click();
  await expect(status).toHaveText("Copied URL");
  await expect(alert).toHaveText("");
  await page.getByRole("button", { name: "Add danger" }).click();
  await expect(alert).toHaveText("Payment failed");
});

// #178: toasts time out on their own and the visible stack is capped. The page's
// clock is paused, so time passes only through clock.runFor.
test.describe("toast timeouts and stack cap", () => {
  const region = (page) =>
    page.getByRole("region", { name: "Notifications", exact: true });
  // Toasts on screen, without one that is still easing out.
  const toasts = (page) => region(page).locator("li:not([data-closed])");
  const call = (page, method, ...args) =>
    page.evaluate(
      ([name, rest]) => window.__toaster[name](...rest),
      [method, args],
    );
  const dismissed = (page) =>
    page.evaluate(() => [...window.__toaster.dismissed]);
  const pausedClock = async (page, go) => {
    await page.clock.install({ time: new Date("2026-12-16T10:00:00Z") });
    await go();
    await page.clock.pauseAt(new Date("2026-12-16T11:00:00Z"));
  };
  const start = (page) =>
    pausedClock(page, async () => {
      await open(page, "toaster-timed");
      await page.waitForFunction(() => window.__toaster);
    });
  const eight = Array.from({ length: 8 }, (_, i) => ({
    id: `t${i + 1}`,
    title: `Toast ${i + 1}`,
    duration: Infinity,
  }));

  test("a toast dismisses itself after 5 seconds", async ({ page }) => {
    await start(page);
    await call(page, "add", { id: "a", title: "Saved" });
    await expect(toasts(page)).toHaveCount(1);
    await page.clock.runFor(4900);
    await expect(toasts(page)).toHaveCount(1);
    expect(await dismissed(page)).toEqual([]);
    await page.clock.runFor(200);
    await expect(toasts(page)).toHaveCount(0);
    expect(await dismissed(page)).toEqual(["a"]);
  });

  test("a danger toast stays until dismissed, unless it has a duration", async ({
    page,
  }) => {
    await start(page);
    await call(
      page,
      "add",
      { id: "error", title: "Printer unavailable", tone: "danger" },
      { id: "timed", title: "Try again", tone: "danger", duration: 2000 },
      { id: "kept", title: "Conflict", tone: "danger", duration: Infinity },
    );
    await expect(toasts(page)).toHaveCount(3);
    await page.clock.runFor(1900);
    await expect(toasts(page)).toHaveCount(3);
    await page.clock.runFor(200);
    const kept = [/Printer unavailable/, /Conflict/];
    await expect(toasts(page)).toHaveText(kept);
    await page.clock.runFor(60_000);
    await expect(toasts(page)).toHaveText(kept);
    expect(await dismissed(page)).toEqual(["timed"]);
  });

  test("a toast's duration overrides the default, and Infinity keeps it", async ({
    page,
  }) => {
    await start(page);
    await call(
      page,
      "add",
      { id: "short", title: "Short", duration: 1000 },
      { id: "default", title: "Default" },
      { id: "long", title: "Long", duration: 10_000 },
      { id: "sticky", title: "Sticky", duration: Infinity },
    );
    await expect(toasts(page)).toHaveCount(4);
    await page.clock.runFor(1100);
    await expect.poll(() => dismissed(page)).toEqual(["short"]);
    await page.clock.runFor(4000);
    await expect.poll(() => dismissed(page)).toEqual(["short", "default"]);
    await page.clock.runFor(5000);
    await expect
      .poll(() => dismissed(page))
      .toEqual(["short", "default", "long"]);
    await page.clock.runFor(60_000);
    await expect(toasts(page)).toHaveText([/Sticky/]);
  });

  test("hovering a toast pauses the stack, which then resumes with the time left", async ({
    page,
  }) => {
    await start(page);
    await call(
      page,
      "add",
      { id: "a", title: "First" },
      { id: "b", title: "Second" },
    );
    await expect(toasts(page)).toHaveCount(2);
    await page.clock.runFor(3000);
    await toasts(page).first().hover();
    await page.clock.runFor(60_000);
    await expect(toasts(page)).toHaveCount(2);
    await page.mouse.move(0, 0);
    await page.clock.runFor(1900);
    await expect(toasts(page)).toHaveCount(2);
    await page.clock.runFor(200);
    await expect(toasts(page)).toHaveCount(0);
    expect(await dismissed(page)).toEqual(["a", "b"]);
  });

  test("keyboard focus in a toast pauses it until focus leaves", async ({
    page,
  }) => {
    await start(page);
    await page.getByRole("button", { name: "Outside" }).focus();
    await call(page, "add", { id: "a", title: "Saved" });
    const dismiss = region(page).getByRole("button", { name: "Dismiss Saved" });
    await expect(dismiss).toBeVisible();
    await page.clock.runFor(3000);
    await page.keyboard.press("Tab");
    await expect(dismiss).toBeFocused();
    await page.clock.runFor(60_000);
    await expect(dismiss).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(page.getByRole("button", { name: "Outside" })).toBeFocused();
    await page.clock.runFor(1900);
    await expect(toasts(page)).toHaveCount(1);
    await page.clock.runFor(200);
    await expect(toasts(page)).toHaveCount(0);
  });

  test("focus left by a mouse click does not pause the stack", async ({
    page,
  }) => {
    await start(page);
    await call(
      page,
      "add",
      { id: "a", title: "First" },
      { id: "b", title: "Second" },
      { id: "c", title: "Third" },
    );
    await region(page).getByRole("button", { name: "Dismiss First" }).click();
    await expect(toasts(page)).toHaveCount(2);
    // Dismissing moved focus to the next toast, without a focus ring.
    const next = region(page).getByRole("button", { name: "Dismiss Second" });
    await expect(next).toBeFocused();
    expect(await next.evaluate((el) => el.matches(":focus-visible"))).toBe(
      false,
    );
    await page.mouse.move(0, 0);
    await page.clock.runFor(5100);
    await expect(toasts(page)).toHaveCount(0);
    expect(await dismissed(page)).toEqual(["a", "b", "c"]);
    // A timeout moves focus on too, never to the page body.
    await expect(region(page)).toBeFocused();
  });

  test("a focused toast removed by the app does not leave the rest paused", async ({
    page,
  }) => {
    await start(page);
    await call(
      page,
      "add",
      { id: "a", title: "First" },
      { id: "b", title: "Second" },
    );
    const dismiss = region(page).getByRole("button", { name: "Dismiss First" });
    await dismiss.focus();
    await expect(dismiss).toBeFocused();
    // The browser sends no blur for an element that is removed.
    await call(page, "remove", "a");
    await expect(toasts(page)).toHaveText([/Second/]);
    await page.clock.runFor(5100);
    await expect(toasts(page)).toHaveCount(0);
    expect(await dismissed(page)).toEqual(["b"]);
  });

  test("a re-render keeps the countdown, and a new duration restarts it", async ({
    page,
  }) => {
    await start(page);
    await call(page, "set", [{ id: "a", title: "Saved" }]);
    await expect(toasts(page)).toHaveCount(1);
    await page.clock.runFor(3000);
    // New item objects and a new onDismiss, as an app that maps its queue makes.
    await call(page, "set", [{ id: "a", title: "Saved again" }]);
    await expect(toasts(page)).toHaveText([/Saved again/]);
    await page.clock.runFor(2100);
    await expect(toasts(page)).toHaveCount(0);

    await call(page, "set", [
      { id: "b", title: "Uploading", duration: Infinity },
    ]);
    await page.clock.runFor(60_000);
    await expect(toasts(page)).toHaveText([/Uploading/]);
    await call(page, "set", [{ id: "b", title: "Uploaded", duration: 2000 }]);
    await expect(toasts(page)).toHaveText([/Uploaded/]);
    await page.clock.runFor(1900);
    await expect(toasts(page)).toHaveCount(1);
    await page.clock.runFor(200);
    await expect(toasts(page)).toHaveCount(0);
  });

  test("a timeout calls onDismiss once, even if the app keeps the toast", async ({
    page,
  }) => {
    await start(page);
    await call(page, "ignoreDismiss");
    await call(page, "set", [{ id: "a", title: "Kept" }]);
    await expect(toasts(page)).toHaveCount(1);
    await page.clock.runFor(5100);
    await expect.poll(() => dismissed(page)).toEqual(["a"]);
    await call(page, "set", [{ id: "a", title: "Kept still" }]);
    await expect(toasts(page)).toHaveText([/Kept still/]);
    await page.clock.runFor(60_000);
    expect(await dismissed(page)).toEqual(["a"]);
  });

  test("a toast the app removes with its own timer is never reported again", async ({
    page,
  }) => {
    await start(page);
    await page.evaluate(() => {
      window.__toaster.add(
        { id: "app", title: "App timer" },
        { id: "kit", title: "Kit timer" },
      );
      setTimeout(() => window.__toaster.remove("app"), 3000);
    });
    await expect(toasts(page)).toHaveCount(2);
    await page.clock.runFor(3100);
    await expect(toasts(page)).toHaveText([/Kit timer/]);
    await page.clock.runFor(60_000);
    await expect(toasts(page)).toHaveCount(0);
    // GitDocs' onDismiss clears every toast when the id is no longer queued.
    expect(await dismissed(page)).toEqual(["kit"]);
  });

  test("the stack shows the five newest toasts and keeps the rest queued", async ({
    page,
  }) => {
    await start(page);
    await call(page, "add", ...eight);
    const status = region(page).getByRole("status");
    await expect(status).toContainText("Toast 8");
    await expect(toasts(page)).toHaveText(
      [4, 5, 6, 7, 8].map((n) => new RegExp(`Toast ${n}`)),
    );
    // Held back, not dismissed: each is still announced, and shows again later.
    await expect(status).toContainText("Toast 1.");
    expect(await dismissed(page)).toEqual([]);
    const announced = await status.textContent();
    await call(page, "remove", "t8");
    await expect(toasts(page)).toHaveText(
      [3, 4, 5, 6, 7].map((n) => new RegExp(`Toast ${n}`)),
    );
    expect(await status.textContent()).toBe(announced);
  });

  test("a toast held back by the cap keeps counting down", async ({ page }) => {
    await start(page);
    await call(page, "add", { id: "old", title: "Old toast" });
    await expect(toasts(page)).toHaveCount(1);
    await page.clock.runFor(1000);
    await call(page, "add", ...eight.slice(0, 5));
    const five = [1, 2, 3, 4, 5].map((n) => new RegExp(`Toast ${n}`));
    await expect(toasts(page)).toHaveText(five);
    await page.clock.runFor(3900);
    expect(await dismissed(page)).toEqual([]);
    await page.clock.runFor(200);
    await expect.poll(() => dismissed(page)).toEqual(["old"]);
    // Room appears, and the expired toast does not come back.
    await call(page, "remove", "t5");
    await expect(toasts(page)).toHaveText(five.slice(0, 4));
  });

  test("the cap never removes the toast that holds focus", async ({ page }) => {
    await start(page);
    await call(page, "add", eight[0]);
    const first = region(page).getByRole("button", { name: "Dismiss Toast 1" });
    await page.getByRole("button", { name: "Outside" }).focus();
    await expect(first).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(first).toBeFocused();
    await call(page, "add", ...eight.slice(1));
    await expect(toasts(page)).toHaveText(
      [1, 5, 6, 7, 8].map((n) => new RegExp(`Toast ${n}`)),
    );
    await expect(first).toBeFocused();
  });

  test("the playground's Show toast button does not fill the page", async ({
    page,
  }) => {
    await pausedClock(page, () => page.goto("/?component=Toaster&theme=light"));
    const show = page.getByRole("button", { name: "Show toast" });
    for (let i = 0; i < 8; i++) {
      await show.click();
      // The preview uses Date.now() as the id.
      await page.clock.runFor(10);
    }
    await expect(toasts(page)).toHaveCount(5);
    await page.mouse.move(0, 0);
    await page.clock.runFor(60_000);
    await expect(toasts(page).filter({ hasText: "Copied URL" })).toHaveCount(0);
  });
});

test("dismissing a notice moves focus to the next control", async ({
  page,
}) => {
  await open(page, "notice");
  await page.getByRole("button", { name: "Dismiss Heads up" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Heads up")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "After" })).toBeFocused();
});

test("an announcing notice changes its status region after mounting", async ({
  page,
}) => {
  await open(page, "notice");
  await page.evaluate(() => {
    const added = [];
    window.__added = added;
    new MutationObserver((records) => {
      for (const record of records)
        if (
          record.target instanceof Element &&
          record.target.getAttribute("role") === "status"
        )
          for (const node of record.addedNodes)
            added.push(`${node.nodeName}:${node.textContent}`);
    }).observe(document.body, { childList: true, subtree: true });
  });
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByRole("status")).toContainText("Settings saved");
  // A screen reader only hears changes inside a region already present.
  await expect
    .poll(() => page.evaluate(() => window.__added))
    .toContain("STRONG:Settings saved");
});

test("the save bar's status region exists before the bar opens", async ({
  page,
}) => {
  await open(page, "savebar");
  const status = page.getByRole("status");
  await expect(status).toHaveCount(1);
  await expect(status).toHaveText("");
  await page.getByRole("button", { name: "Edit" }).click();
  await expect(status).toHaveText("You have unsaved changes.");
  await expect(
    page.getByRole("region", { name: "You have unsaved changes." }),
  ).toBeVisible();
});

test("tabs follow reading direction in right-to-left text", async ({
  page,
}) => {
  await open(page, "tabs-rtl");
  await page.getByRole("tab", { name: "One" }).focus();
  await page.keyboard.press("ArrowLeft");
  const two = page.getByRole("tab", { name: "Two" });
  await expect(two).toHaveAttribute("aria-selected", "true");
  await expect(two).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "One" })).toBeFocused();
});

test("tabs stay reachable when the value matches no tab", async ({ page }) => {
  await open(page, "tabs-missing");
  await page.getByRole("button", { name: "Before tabs" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("tab", { name: "One" })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Two" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});

test("a container provider hydrates server markup without a mismatch", async ({
  page,
}) => {
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ colorScheme: "dark" });
  await open(page, "hydrate");
  const wrapper = page.locator("#root > [data-mortar-appearance]");
  await expect(wrapper).toHaveText("Hydrated");
  // Server snapshot is light; after hydration it follows the system.
  await expect(wrapper).toHaveAttribute("data-mortar-appearance", "dark");
  expect(errors).toEqual([]);
});

// A runtime brand (ThemeProvider brandTokens) reaches the provider's own
// content, inverse bands and the overlays it portals out of its wrapper.
const BLUE = "rgb(29, 78, 216)";
const LIGHT_BLUE = "rgb(147, 197, 253)";
test("a runtime brand reaches a container's content and its overlays", async ({
  page,
}) => {
  await open(page, "brand-container");
  const wrapper = page.locator("[data-mortar-brand='acme']").first();
  await expect(wrapper).toHaveAttribute("data-mortar-appearance", "dark");
  expect(await tokenColor(page, "--m-primary", wrapper)).toBe(LIGHT_BLUE);
  expect(
    await background(
      page.getByRole("button", { name: "Primary", exact: true }),
    ),
  ).toBe(LIGHT_BLUE);
  // One stylesheet for the brand, rendered with the provider.
  await expect(
    page.locator("style[data-mortar-brand-style='acme']"),
  ).toHaveCount(1);

  const trigger = page.getByRole("button", { name: "Actions" });
  await trigger.focus();
  await page.keyboard.press("ArrowDown");
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  expect(await tokenColor(page, "--m-primary", menu)).toBe(LIGHT_BLUE);
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Open dialog" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  // The theme scope sits inside Headless UI's root, around the panel.
  expect(
    await tokenColor(page, "--m-primary", dialog.locator(".m-dialog-panel")),
  ).toBe(LIGHT_BLUE);
});

test("a runtime brand themes the document and flips in inverse bands", async ({
  page,
}) => {
  await open(page, "brand-document");
  await expect(page.locator("html")).toHaveAttribute(
    "data-mortar-brand",
    "acme",
  );
  expect(
    await background(
      page.getByRole("button", { name: "Primary", exact: true }),
    ),
  ).toBe(BLUE);
  // Inverse bands use the brand's dark values.
  expect(
    await background(page.getByRole("button", { name: "Inverse primary" })),
  ).toBe(LIGHT_BLUE);
});

// Review on #64: the accent hover and active wash moves away from the on-accent
// text (white under dark text), so contrast rises instead of falling.
test("the accent wash moves away from dark on-accent text", async ({
  page,
}) => {
  await open(page, "brand-accent");
  const button = page.getByRole("button", { name: "Accent action" });
  const layers = () =>
    button.evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(await layers()).not.toContain("oklab(1 0 0");
  await button.hover();
  expect(await layers()).toMatch(/^linear-gradient\(oklab\(1 0 0 \/ 0\.15\)/);
  await page.mouse.down();
  expect(await layers()).toMatch(/^linear-gradient\(oklab\(1 0 0 \/ 0\.28\)/);
  await page.mouse.up();
});

// #104: leadingIcon and suffix align with the text box, not the field label.
test("Input adornments sit inside the text box beside the value", async ({
  page,
}) => {
  await open(page, "input-adornments");
  const search = page.getByRole("searchbox", { name: "Search restaurants" });
  const tax = page.getByRole("spinbutton", { name: "Tax rate" });
  await expect(search).toBeVisible();
  await expect(tax).toBeVisible();
  const searchAlign = await search.evaluate((input) => {
    const group = input.closest(".m-input-group");
    const icon = group?.querySelector(".m-input-icon");
    const field = input.closest(".m-field");
    const label = field?.querySelector("label");
    if (!group || !icon || !label) return null;
    const i = input.getBoundingClientRect();
    const g = icon.getBoundingClientRect();
    const l = label.getBoundingClientRect();
    return {
      iconInGroup: group.contains(icon),
      iconMidY: (g.top + g.bottom) / 2,
      inputMidY: (i.top + i.bottom) / 2,
      labelMidY: (l.top + l.bottom) / 2,
    };
  });
  expect(searchAlign).toBeTruthy();
  expect(searchAlign.iconInGroup).toBe(true);
  expect(Math.abs(searchAlign.iconMidY - searchAlign.inputMidY)).toBeLessThan(
    2,
  );
  expect(
    Math.abs(searchAlign.iconMidY - searchAlign.labelMidY),
  ).toBeGreaterThan(8);
  const taxAlign = await tax.evaluate((input) => {
    const group = input.closest(".m-input-group");
    const suffix = [...(group?.children ?? [])].find(
      (el) => el.tagName === "SPAN" && el.textContent === "%",
    );
    if (!group || !suffix) return null;
    const i = input.getBoundingClientRect();
    const s = suffix.getBoundingClientRect();
    return {
      suffixInGroup: group.contains(suffix),
      suffixMidY: (s.top + s.bottom) / 2,
      inputMidY: (i.top + i.bottom) / 2,
    };
  });
  expect(taxAlign).toBeTruthy();
  expect(taxAlign.suffixInGroup).toBe(true);
  expect(Math.abs(taxAlign.suffixMidY - taxAlign.inputMidY)).toBeLessThan(2);
});

// #78: a Switch or Checkbox whose description appears and disappears as it
// toggles keeps keyboard focus, so Space can toggle it again.
for (const [role, name] of [
  ["switch", "Show revoked keys"],
  ["checkbox", "Include archived"],
])
  test(`a ${role} keeps focus while its description comes and goes`, async ({
    page,
  }) => {
    await open(page, "choice-description");
    const control = page.getByRole(role, { name });
    await control.focus();
    for (const checked of [true, false, true, false]) {
      await page.keyboard.press("Space");
      if (checked) await expect(control).toBeChecked();
      else await expect(control).not.toBeChecked();
      await expect(control).toBeFocused();
    }
  });

async function referenced(dialog, attribute) {
  const value = await dialog.getAttribute(attribute);
  expect(value, attribute).toBeTruthy();
  const id = value.split(/\s+/)[0];
  return dialog.locator(`[id="${id.replaceAll('"', '\\"')}"]`);
}

test("a modal keeps an accessible name for a string or node title and describes its subtitle (#160)", async ({
  page,
}) => {
  await open(page, "modal-description");

  await page.getByRole("button", { name: "Open string title" }).click();
  const plain = page.getByRole("dialog");
  await expect(plain).toHaveAccessibleName("Create project");
  await expect(plain).not.toHaveAccessibleName(/object Object/);
  await expect(plain).not.toHaveAttribute("aria-describedby");
  const plainLabel = await referenced(plain, "aria-labelledby");
  await expect(plainLabel).toHaveText("Create project");
  await page.keyboard.press("Escape");
  await expect(plain).toHaveCount(0);

  await page.getByRole("button", { name: "Open described dialog" }).click();
  const rich = page.getByRole("dialog");
  await expect(rich).toHaveAccessibleName("Rename Draft");
  await expect(rich).not.toHaveAccessibleName(/object Object/);
  await expect(rich).toHaveAccessibleDescription(
    "Choose a new name before continuing. It is shown on the project.",
  );
  const richLabel = await referenced(rich, "aria-labelledby");
  const richDescription = await referenced(rich, "aria-describedby");
  await expect(richLabel).toContainText("Rename");
  await expect(richLabel).toContainText("Draft");
  await expect(richDescription).toHaveClass(/m-dialog-description/);
  await expect(richDescription).toContainText(
    "Choose a new name before continuing.",
  );
  await expect(richDescription).toContainText("It is shown on the project.");
  await page.keyboard.press("Escape");
  await expect(rich).toHaveCount(0);

  await page.getByRole("button", { name: "Open contained dialog" }).click();
  const contained = page.getByRole("dialog");
  await expect(contained).toHaveAttribute("data-portal", "contained");
  await expect(contained).toHaveAccessibleName("Widget options");
  await expect(contained).not.toHaveAccessibleName(/object Object/);
  await expect(contained).toHaveAccessibleDescription("Saved with this item.");
  const containedLabel = await referenced(contained, "aria-labelledby");
  const containedDescription = await referenced(contained, "aria-describedby");
  await expect(containedLabel).toContainText("Widget");
  await expect(containedLabel).toContainText("options");
  await expect(containedDescription).toHaveClass(/m-dialog-description/);
  await expect(containedDescription).toHaveText("Saved with this item.");
});

for (const width of [320, 375])
  test(`MetricGroup and SegmentedControl fit a ${width}px screen`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page, "narrow");
    // No page-level sideways scroll.
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    // #81: no metric value is clipped, and short values still pair up.
    const clipped = await page
      .locator(".m-metrics dd")
      .evaluateAll((all) =>
        all
          .filter((dd) => dd.scrollWidth > dd.clientWidth + 1)
          .map((dd) => dd.textContent),
      );
    expect(clipped).toEqual([]);
    const short = page.locator('.m-metrics[aria-label="Short"] dd');
    const [a, b] = await short.evaluateAll((all) =>
      all.map((dd) => dd.getBoundingClientRect().top),
    );
    expect(a).toBe(b);
    // #80: the control scrolls inside itself, and the selected option (the
    // last, initially off the end) is in view, on mount and after a change.
    const control = page.getByRole("group", { name: "Range" });
    const inView = (name) =>
      control.evaluate((root, label) => {
        const option = [...root.querySelectorAll("button")].find(
          (b) => b.textContent === label,
        );
        const outer = root.getBoundingClientRect();
        const inner = option.getBoundingClientRect();
        return inner.left >= outer.left - 1 && inner.right <= outer.right + 1;
      }, name);
    expect(
      await control.evaluate((el) => el.scrollWidth > el.clientWidth),
    ).toBe(true);
    expect(await inView("Year to date")).toBe(true);
    await control.getByRole("button", { name: "Last hour" }).click();
    await expect(
      control.getByRole("button", { name: "Last hour" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(await inView("Last hour")).toBe(true);
    // Keyboard focus moving along the options keeps the focused one visible.
    await control.getByRole("button", { name: "Last hour" }).focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
    await expect(
      control.getByRole("button", { name: "Year to date" }),
    ).toBeFocused();
    expect(await inView("Year to date")).toBe(true);
  });

test.describe("SlideOver motion", () => {
  test.use({ reducedMotion: "no-preference" });

  for (const portal of ["contained", "document"])
    test(`a ${portal} sheet slides up, slides down, then says it has gone`, async ({
      page,
    }) => {
      await open(page, "sheet-motion");
      const opener = page.getByRole("button", { name: `Open ${portal} sheet` });
      const after = page.getByLabel(`${portal} after close`);
      await opener.click();
      const dialog = page.getByRole("dialog", { name: `Ordering (${portal})` });
      const panel = dialog.locator(".m-slide-over");
      const backdrop = page.locator(".m-backdrop").last();
      // Entering: 280ms, a strong ease-out, from below; the backdrop fades
      // on the same timing.
      for (const el of [panel, backdrop]) {
        await expect(el).toHaveCSS("transition-duration", "0.28s");
        await expect(el).toHaveCSS(
          "transition-timing-function",
          "cubic-bezier(0.2, 0.8, 0.2, 1)",
        );
      }
      await expect(panel).toHaveCSS("transition-property", "translate");
      await expect(panel).toHaveCSS("translate", "none");
      await expect(after).toHaveText("0");

      // Leaving: still there, marked as leaving, 200ms and speeding up.
      await page.keyboard.press("Escape");
      const leaving = portal === "contained" ? dialog : panel;
      await expect(leaving).toHaveAttribute("data-leave", "");
      await expect(panel).toHaveCSS("transition-duration", "0.2s");
      await expect(panel).toHaveCSS(
        "transition-timing-function",
        "cubic-bezier(0.4, 0, 1, 1)",
      );
      await expect(backdrop).toHaveCSS("transition-duration", "0.2s");
      expect(await after.textContent()).toBe("0");
      // Then it is removed, focus is back on the opener, and the callback
      // has fired once.
      await expect(dialog).toHaveCount(0);
      await expect(after).toHaveText("1");
      await expect(opener).toBeFocused();
    });

  test("reopening a contained sheet while it slides out keeps it open", async ({
    page,
  }) => {
    await open(page, "sheet-motion");
    const opener = page.getByRole("button", { name: "Open contained sheet" });
    await opener.click();
    const dialog = page.getByRole("dialog", { name: "Ordering (contained)" });
    await expect(dialog.locator(".m-slide-over")).toHaveCSS(
      "translate",
      "none",
    );
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveAttribute("data-leave", "");
    // While it leaves it is inert: clicks go nowhere and it cannot be reopened
    // from inside, but the opener outside still works.
    await opener.click();
    await expect(dialog).not.toHaveAttribute("data-leave");
    await page.waitForTimeout(400);
    await expect(dialog).toBeVisible();
    await expect(page.getByLabel("contained after close")).toHaveText("0");
  });
});

test("reduced motion: a sheet closes at once and still says it has gone", async ({
  page,
}) => {
  await open(page, "sheet-motion");
  for (const portal of ["contained", "document"]) {
    const opener = page.getByRole("button", { name: `Open ${portal} sheet` });
    await opener.click();
    const dialog = page.getByRole("dialog", { name: `Ordering (${portal})` });
    await expect(dialog.locator(".m-slide-over")).toHaveCSS(
      "transition-duration",
      "0s",
    );
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(page.getByLabel(`${portal} after close`)).toHaveText("1");
    await expect(opener).toBeFocused();
  }
});

test('descriptionPlacement="inline" puts the description on the title row', async ({
  page,
}) => {
  await open(page, "sheet-motion");
  await page.getByRole("button", { name: "Open contained sheet" }).click();
  const dialog = page.getByRole("dialog", { name: "Ordering (contained)" });
  // It stays the dialog's description.
  await expect(dialog).toHaveAccessibleDescription("Bella Napoli, Leeds");
  const title = dialog.getByRole("heading", { name: "Ordering (contained)" });
  const description = dialog.getByText("Bella Napoli, Leeds");
  const search = dialog.getByRole("searchbox", { name: "Search" });
  const [t, d, s] = await Promise.all(
    [title, description, search].map((l) => l.boundingBox()),
  );
  // On the title row, after the title and before the actions, 13px.
  expect(d.x).toBeGreaterThan(t.x + t.width);
  expect(d.x + d.width).toBeLessThanOrEqual(s.x);
  expect(Math.abs(d.y + d.height - (t.y + t.height))).toBeLessThan(6);
  await expect(description).toHaveCSS("font-size", "13px");
  // In a narrow header it is hidden, and still describes the dialog.
  await page.getByTestId("widget").evaluate((el) => (el.style.width = "400px"));
  await expect(description).toBeHidden();
  await expect(dialog).toHaveAccessibleDescription("Bella Napoli, Leeds");
});

test("--m-page-width and --m-page-gutter set one centred page column in both shells", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const column = async () => {
    const main = page.locator("main");
    await expect(main).toBeVisible();
    const box = await main.boundingBox();
    const gutter = await main.evaluate(
      (el) => getComputedStyle(el).paddingLeft,
    );
    return { box, gutter };
  };

  // AppShell width="lg": the column is centred beside the sidebar.
  await open(page, "page-width-app");
  let { box, gutter } = await column();
  const area = await page.locator(".m-app-main").boundingBox();
  expect(Math.round(box.width)).toBe(900);
  expect(
    Math.abs(box.x - area.x - (area.x + area.width - (box.x + box.width))),
  ).toBeLessThanOrEqual(1);
  expect(gutter).toBe("40px");

  // Without width it fills the space beside the sidebar, as before; the
  // gutter still applies.
  await open(page, "page-width-app-full");
  ({ box, gutter } = await column());
  const full = await page.locator(".m-app-main").boundingBox();
  expect(Math.round(box.width)).toBe(Math.round(full.width));
  expect(gutter).toBe("40px");

  // StackedShell's default column reads the same tokens.
  await open(page, "page-width-stacked");
  ({ box, gutter } = await column());
  expect(Math.round(box.width)).toBe(900);
  expect(Math.round(box.x)).toBe(Math.round((1440 - 900) / 2));
  expect(gutter).toBe("40px");
});

test("a top bar takes breadcrumbs, a search field, menus in labelled columns, a sections row and a counted link", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "top-bar-tools");
  const bar = page.locator(".m-navbar");
  const searches = page.getByLabel("Searches");
  await expect(
    bar.getByRole("navigation", { name: "Breadcrumb" }),
  ).toBeVisible();

  // A wide search field: a click or Cmd/Ctrl+K opens the search.
  const field = bar.getByRole("button", { name: /^Jump to a page/ });
  expect((await field.boundingBox()).width).toBeGreaterThan(300);
  await field.click();
  await expect(searches).toHaveText("1");
  await page.keyboard.press("ControlOrMeta+k");
  await expect(searches).toHaveText("2");

  // More lists its sections side by side, each named by its heading.
  await bar.getByRole("button", { name: "More" }).click();
  const storefront = page.getByRole("group", { name: "Storefront" });
  const setup = page.getByRole("group", { name: "Setup" });
  await expect(storefront.getByRole("link", { name: "Hours" })).toBeVisible();
  await expect(setup.getByRole("link", { name: "Billing" })).toBeVisible();
  const [left, right] = [
    await storefront.boundingBox(),
    await setup.boundingBox(),
  ];
  expect(right.x).toBeGreaterThanOrEqual(left.x + left.width - 1);
  expect(Math.abs(right.y - left.y)).toBeLessThanOrEqual(1);
  await page.keyboard.press("Escape");

  // The row under the bar: the sections as pills, then the open section's tabs.
  await expect(
    page
      .getByRole("navigation", { name: "Sections" })
      .getByRole("link", { name: "Operate" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    page
      .getByRole("navigation", { name: "Operate pages" })
      .getByRole("link", { name: "Orders" }),
  ).toHaveAttribute("aria-current", "page");

  // A link button with an icon and a count, named by both.
  const goLive = page.getByRole("link", { name: "Go live 2" });
  await expect(goLive.locator(".m-button-count")).toHaveText("2");
  await expect(goLive.locator(".m-button-icon")).toHaveAttribute(
    "aria-hidden",
    "true",
  );

  // Browse opens its sections as columns side by side, and keeps arrow keys.
  await page.getByRole("button", { name: "Browse" }).click();
  const menu = page.getByRole("menu");
  await expect(menu.locator(".m-menu-heading")).toHaveText([
    "Operate",
    "Storefront",
    "Setup",
  ]);
  const columns = await menu.locator(".m-menu-column").all();
  const [first, second] = [
    await columns[0].boundingBox(),
    await columns[1].boundingBox(),
  ];
  expect(second.x).toBeGreaterThan(first.x);
  expect(Math.abs(second.y - first.y)).toBeLessThanOrEqual(1);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(
    menu.getByRole("menuitem", { name: "Customers" }),
  ).toHaveAttribute("data-focus", "");
});

test("a top bar's search can be a magnifier that keeps Cmd/Ctrl+K and stays in the bar on narrow screens", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "top-bar-icon");
  const searches = page.getByLabel("Searches");
  const button = page.locator(".m-navbar").getByRole("button", {
    name: "Search",
  });
  await button.click();
  await expect(searches).toHaveText("1");
  await page.keyboard.press("ControlOrMeta+k");
  await expect(searches).toHaveText("2");
  await page.setViewportSize({ width: 390, height: 800 });
  // Not folded into the menu with the actions.
  await expect(button).toBeVisible();
  await expect(page.getByRole("link", { name: "Go live 2" })).toBeHidden();
});

test('AppShell sidebar="panel": a rail of the sections beside the open section\'s links', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "app-shell-panel");
  const sidebar = page.locator(".m-sidebar");
  const tabs = sidebar.getByRole("group", { name: "Sections" });
  await expect(tabs.getByRole("button")).toHaveText([
    "LLaunch",
    "OOperate",
    "SStorefront",
  ]);
  // The section holding the current page is open.
  const operate = tabs.getByRole("button", { name: "Operate" });
  await expect(operate).toHaveAttribute("aria-pressed", "true");
  const panel = sidebar.getByRole("region", { name: "Operate" });
  await expect(panel.getByText("Run today's service")).toBeVisible();
  const nav = panel.getByRole("navigation", { name: "Workspace navigation" });
  await expect(nav.getByRole("link", { name: /^Orders/ })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(nav.getByRole("link", { name: /^Customers/ })).toContainText(
    "Profiles and order history",
  );
  // Another section opens in the panel, with its content after its links.
  await tabs.getByRole("button", { name: "Launch" }).click();
  await expect(tabs.getByRole("button", { name: "Launch" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const launch = sidebar.getByRole("region", { name: "Launch" });
  await expect(launch.getByRole("link", { name: /^Go live/ })).toBeVisible();
  await expect(launch.getByText("Checklist")).toBeVisible();
  // The rail's foot, the panel's foot, and a rail and panel side by side.
  await expect(sidebar.getByRole("button", { name: "Theme" })).toBeVisible();
  await expect(
    sidebar.getByRole("link", { name: "View public page" }),
  ).toBeVisible();
  expect(Math.round((await sidebar.boundingBox()).width)).toBe(312);
  // Narrow screens list every section in the drawer.
  await page.setViewportSize({ width: 390, height: 800 });
  await page.getByRole("button", { name: "Open navigation" }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByRole("group", { name: "Storefront" })).toBeVisible();
  await expect(drawer.getByRole("link", { name: /^Menu/ })).toBeVisible();
});

test("AppShell pins and filter: pinned links first, the rest under a disclosure, stars, and a filter on /", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "app-shell-pins");
  const nav = page.locator(".m-sidebar").getByRole("navigation");
  const pinned = nav.getByRole("group", { name: "Pinned" });
  await expect(pinned.getByRole("link")).toHaveText(["Orders", "Menu"]);
  await expect(
    nav.getByRole("button", { name: "Unpin Orders" }),
  ).toHaveAttribute("aria-pressed", "true");
  const toggle = nav.getByRole("button", { name: /^All tools/ });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toContainText("2");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(
    nav.getByRole("group", { name: "Storefront" }).getByRole("link"),
  ).toHaveText(["Hours"]);
  await nav.getByRole("button", { name: "Pin Hours" }).click();
  await expect(page.getByLabel("Pinned pages")).toHaveText(
    "#orders,#menu,#hours",
  );
  await expect(pinned.getByRole("link")).toHaveText([
    "Orders",
    "Menu",
    "Hours",
  ]);

  // "/" focuses the filter; typing narrows the links, opening All tools.
  await page.getByText("Pinned:").click();
  await page.keyboard.press("/");
  const field = page.getByRole("searchbox", { name: "Find a page" });
  await expect(field).toBeFocused();
  await field.fill("cust");
  await expect(nav.getByRole("link")).toHaveText(["Customers"]);
  await field.fill("zzz");
  await expect(nav.getByRole("status")).toHaveText("No page matches that.");
  await page.keyboard.press("Escape");
  await expect(field).toHaveValue("");
  await expect(nav.getByRole("status")).toHaveText("");
});

test("on a phone an AppShell's tab bar sticks to the bottom, keeps the page's end clear and opens the navigation from More", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await open(page, "app-shell-tab-bar");
  const bar = page.getByRole("navigation", { name: "Quick links" });
  await expect(bar.getByRole("link")).toHaveText([
    "Orders3",
    "Menu",
    "Go live2",
    "Analytics",
  ]);
  const orders = bar.getByRole("link", { name: /^Orders/ });
  await expect(orders).toHaveAttribute("aria-current", "page");
  // The count rides on the icon's corner, in its tone.
  const count = orders.locator(".m-nav-count");
  expect(await background(count)).toBe(
    await tokenColor(page, "--m-danger", bar),
  );
  const [countBox, iconBox] = await Promise.all([
    count.boundingBox(),
    orders.locator(".m-nav-icon").boundingBox(),
  ]);
  expect(countBox.x).toBeGreaterThan(iconBox.x);
  expect(countBox.y).toBeLessThan(iconBox.y + iconBox.height / 2);
  // Four links and More share the width, each a comfortable touch target.
  const boxes = await bar
    .locator(":scope > :is(a, button)")
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect()));
  expect(boxes).toHaveLength(5);
  for (const box of boxes) expect(box.height).toBeGreaterThanOrEqual(44);
  // It sticks to the bottom of the screen while the page scrolls...
  let box = await bar.boundingBox();
  expect(Math.round(box.y + box.height)).toBe(700);
  // ...and at the end of the page the last row sits above it, not under it.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const row = await page.getByText("Row 40", { exact: true }).boundingBox();
  box = await bar.boundingBox();
  expect(Math.round(box.y + box.height)).toBe(700);
  expect(row.y + row.height).toBeLessThanOrEqual(box.y);
  // More opens the navigation drawer, and focus comes back to it.
  const more = bar.getByRole("button", { name: "More" });
  await expect(more).toHaveAttribute("aria-haspopup", "dialog");
  await expect(more).toHaveAttribute("aria-expanded", "false");
  await more.click();
  const drawer = page.getByRole("dialog", { name: "Kitchen" });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole("link", { name: "Customers" })).toBeVisible();
  await drawer.getByRole("button", { name: "Close navigation" }).click();
  await expect(drawer).toBeHidden();
  await expect(more).toBeFocused();
  // Wide screens never show it.
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(bar).toBeHidden();
});

test("on a short page the tab bar still sits at the bottom of the screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await open(page, "app-shell-tab-bar-short");
  const box = await page
    .getByRole("navigation", { name: "Quick links" })
    .boundingBox();
  expect(Math.round(box.y + box.height)).toBe(700);
});

test("RadioGroup cards with a picture put the radio in its corner and line up their foot lines", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await open(page, "radio-cards");
  const group = page.getByRole("group", { name: "Navigation layout" });
  const cards = group.locator(".m-radio-card");
  await expect(cards).toHaveCount(3);
  const grouped = group.getByRole("radio", { name: /^Grouped/ });
  await expect(grouped).toBeChecked();
  // Named by its label, tag, description and foot line, in that order.
  await expect(grouped).toHaveAccessibleName(
    /^Grouped Recommended Links sorted into groups.* Best for: most stores$/,
  );
  // The picture spans the card's top, with the radio in its top corner.
  const [card, media, radio] = await Promise.all([
    cards.nth(1).boundingBox(),
    cards.nth(1).locator(".m-radio-media").boundingBox(),
    grouped.boundingBox(),
  ]);
  expect(media.width).toBeGreaterThan(card.width - 24);
  expect(radio.x).toBeGreaterThan(media.x + media.width / 2);
  expect(radio.x + radio.width).toBeLessThanOrEqual(media.x + media.width);
  expect(radio.y).toBeGreaterThanOrEqual(media.y);
  expect(radio.y + radio.height).toBeLessThan(media.y + media.height / 2);
  // One row of cards, whose foot lines line up however long the description.
  const tops = await cards.evaluateAll((els) =>
    els.map((el) => Math.round(el.getBoundingClientRect().top)),
  );
  expect(new Set(tops).size).toBe(1);
  const feet = await group
    .locator(".m-radio-meta")
    .evaluateAll((els) =>
      els.map((el) => Math.round(el.getBoundingClientRect().bottom)),
    );
  expect(new Set(feet).size).toBe(1);
  // The tag sits beside the label; the accent tag takes the accent colour.
  const tag = cards.nth(1).locator(".m-radio-badge");
  await expect(tag).toHaveText("Recommended");
  expect(await background(tag)).toBe(
    await tokenColor(page, "--m-accent", group),
  );
  const [label, tagBox] = await Promise.all([
    cards.nth(1).locator("strong").boundingBox(),
    tag.boundingBox(),
  ]);
  expect(tagBox.x).toBeGreaterThan(label.x + label.width);
  expect(
    Math.abs(tagBox.y + tagBox.height / 2 - (label.y + label.height / 2)),
  ).toBeLessThan(4);
  // Any part of a card picks its option.
  await cards.first().locator(".m-radio-media").click();
  await expect(group.getByRole("radio", { name: /^Classic/ })).toBeChecked();
});

test("a top bar's brand opens its locations menu, marked by up/down chevrons", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "top-bar-menus");
  const brand = page.getByRole("button", { name: "Switch location" });
  await expect(brand).toContainText("Kitchen");
  await expect(brand.locator(".m-brand-switch svg")).toHaveCount(1);
  await brand.click();
  const menu = page.getByRole("menu");
  await expect(menu).toContainText("Locations");
  await expect(menu.getByRole("menuitem")).toHaveText([
    /^Kitchen/,
    /^Harbour/,
    /^Add a location/,
  ]);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(brand).toBeFocused();
});

test("Browse opens every page across the full width of the bar; Tab moves into it, and Escape, a press outside or a link closes it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "top-bar-menus");
  const button = page.getByRole("button", { name: "Browse" });
  const panel = page.getByRole("navigation", { name: "Browse" });
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(panel).toBeHidden();
  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(panel).toBeVisible();
  // Under the bar, across its full width.
  const [bar, box] = await Promise.all([
    page.locator(".m-navbar").boundingBox(),
    page.locator(".m-navbar-browse").boundingBox(),
  ]);
  expect(Math.round(box.x)).toBe(Math.round(bar.x));
  expect(Math.round(box.width)).toBe(Math.round(bar.width));
  // Over the bar's bottom rule, as the panel draws its own.
  expect(Math.abs(box.y - (bar.y + bar.height))).toBeLessThanOrEqual(1);
  // Labelled columns, side by side.
  await expect(
    panel.getByRole("list", { name: "Operate" }).getByRole("link"),
  ).toHaveText([/^Orders/, /^Customers/]);
  const columns = await panel
    .locator(".m-navbar-browse-section")
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
  expect(new Set(columns.map(Math.round)).size).toBe(1);
  // Tab moves from the button into the panel.
  await button.focus();
  await page.keyboard.press("Tab");
  await expect(panel.getByRole("link").first()).toBeFocused();
  // Escape closes it and puts focus back on the button.
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(button).toBeFocused();
  // A press outside the bar closes it.
  await button.click();
  await expect(panel).toBeVisible();
  // Below the panel, which covers the top of the page while it is open.
  await page.mouse.click(640, 760);
  await expect(panel).toBeHidden();
  // So does choosing a page.
  await button.click();
  await panel.getByRole("link", { name: /^Customers/ }).click();
  await expect(panel).toBeHidden();
});

test("segmented sections sit in a sunken track with the open one raised, and the search can follow the brand", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "top-bar-menus");
  const sections = page.getByRole("navigation", { name: "Sections" });
  expect(await background(sections.locator("ul"))).toBe(
    await tokenColor(page, "--m-sunken", sections),
  );
  const open_ = sections.getByRole("link", { name: "Operate" });
  await expect(open_).toHaveAttribute("aria-current", "page");
  expect(await background(open_)).toBe(
    await tokenColor(page, "--m-surface", sections),
  );
  expect(
    await background(sections.getByRole("link", { name: "Storefront" })),
  ).toBe("rgba(0, 0, 0, 0)");
  // The search follows the brand; the actions keep to the end of the bar.
  const [brand, search, actions, bar] = await Promise.all([
    page.getByRole("button", { name: "Switch location" }).boundingBox(),
    page.locator(".m-navbar-search").boundingBox(),
    page.locator(".m-navbar > .m-actions").boundingBox(),
    page.locator(".m-navbar").boundingBox(),
  ]);
  expect(search.x - (brand.x + brand.width)).toBeLessThan(28);
  expect(actions.x + actions.width).toBeGreaterThan(bar.x + bar.width - 48);
  await page.screenshot({ path: "test-results/top-bar-menus.png" });
});

test("the panel sidebar's rail shows an icon logo at 16px, centred in its 32px tile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "app-shell-panel-logo");
  const tile = page.locator(".m-section-brand .m-logo");
  const [box, glyph] = await Promise.all([
    tile.boundingBox(),
    tile.locator("svg").boundingBox(),
  ]);
  expect(Math.round(box.width)).toBe(32);
  expect(Math.round(glyph.width)).toBe(16);
  expect(Math.round(glyph.height)).toBe(16);
  expect(
    Math.abs(glyph.x + glyph.width / 2 - (box.x + box.width / 2)),
  ).toBeLessThan(1);
  expect(
    Math.abs(glyph.y + glyph.height / 2 - (box.y + box.height / 2)),
  ).toBeLessThan(1);
});
